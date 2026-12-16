// Mirage order seal, v1.
//
// An order (pair, side, price, size) is encrypted on the trader's device to the matcher's public key.
// Key exchange is X-Wing: X25519 + ML-KEM-768 (NIST FIPS 203) combined, so the seal holds as long as
// either one holds. That matters because sealed orders are public data: anyone can store them today
// and try to open them later with a quantum computer ("harvest now, decrypt later").
//
// Envelope layout (bytes):
//   [0]           version (0x01)
//   [1..1121)     X-Wing ciphertext (1120)
//   [1121..1145)  XChaCha20-Poly1305 nonce (24)
//   [1145..)      AEAD ciphertext: padded order JSON (PAD) + 16-byte tag
//
// The order JSON is padded to a fixed size so the envelope length never hints at the price or size.
// The pair is bound as associated data: it is public (it routes the order to a book) but can't be swapped.
import { ml_kem768_x25519 as xwing } from "@noble/post-quantum/hybrid.js";
import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { randomBytes } from "@noble/hashes/utils.js";

export const VERSION = 1;
export const SCHEME = "X-Wing (X25519 + ML-KEM-768) · XChaCha20-Poly1305";
const INFO = new TextEncoder().encode("mirage/order-seal/v1");
const KEM_CT = 1120, NONCE = 24, TAG = 16, PAD = 160;
export const ENVELOPE_BYTES = 1 + KEM_CT + NONCE + PAD + TAG;

const enc = new TextEncoder(), dec = new TextDecoder();
const aad = pair => enc.encode(`mirage/order-seal/v1|${pair}`);
const keyFrom = ss => hkdf(sha256, ss, undefined, INFO, 32);

export const toHex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
export const fromHex = h => Uint8Array.from(h.match(/../g).map(x => parseInt(x, 16)));
export const toB64 = b => btoa(String.fromCharCode(...b));
export const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const keyId = publicKey => toHex(sha256(publicKey).slice(0, 8));

export function keygen() {
  const { publicKey, secretKey } = xwing.keygen();
  return { publicKey, secretKey, kid: keyId(publicKey) };
}

function checkOrder(o) {
  if (!/^[A-Z0-9]{2,10}\/USDC$/.test(o.pair)) throw new Error("bad pair");
  if (o.side !== "BID" && o.side !== "ASK") throw new Error("bad side");
  if (!(o.price > 0) || !(o.size > 0) || !Number.isFinite(o.price) || !Number.isFinite(o.size)) throw new Error("bad price or size");
}

/** Seal an order to the matcher. Returns the envelope bytes. */
export function sealOrder(order, matcherPublicKey) {
  checkOrder(order);
  const body = enc.encode(JSON.stringify({ v: VERSION, pair: order.pair, side: order.side, price: order.price, size: order.size, t: order.t ?? Date.now() }));
  if (body.length > PAD - 2) throw new Error("order too large to seal");
  const padded = new Uint8Array(PAD);           // [len hi, len lo, json..., zeros]
  padded[0] = body.length >> 8; padded[1] = body.length & 255; padded.set(body, 2);

  const { cipherText, sharedSecret } = xwing.encapsulate(matcherPublicKey);
  const nonce = randomBytes(NONCE);
  const sealed = xchacha20poly1305(keyFrom(sharedSecret), nonce, aad(order.pair)).encrypt(padded);
  sharedSecret.fill(0);

  const out = new Uint8Array(ENVELOPE_BYTES);
  out[0] = VERSION;
  out.set(cipherText, 1);
  out.set(nonce, 1 + KEM_CT);
  out.set(sealed, 1 + KEM_CT + NONCE);
  return out;
}

/** Open an envelope with the matcher's secret key. Throws if it was tampered with or the pair doesn't match. */
export function openOrder(envelope, matcherSecretKey, pair) {
  if (envelope.length !== ENVELOPE_BYTES || envelope[0] !== VERSION) throw new Error("not a v1 envelope");
  const ct = envelope.subarray(1, 1 + KEM_CT);
  const nonce = envelope.subarray(1 + KEM_CT, 1 + KEM_CT + NONCE);
  const sealed = envelope.subarray(1 + KEM_CT + NONCE);
  const ss = xwing.decapsulate(ct, matcherSecretKey);
  const padded = xchacha20poly1305(keyFrom(ss), nonce, aad(pair)).decrypt(sealed);
  ss.fill(0);
  const len = (padded[0] << 8) | padded[1];
  const order = JSON.parse(dec.decode(padded.subarray(2, 2 + len)));
  if (order.pair !== pair) throw new Error("pair mismatch");
  return order;
}
