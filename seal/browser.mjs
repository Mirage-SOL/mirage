// Browser entry, bundled to dist/seal.js. Exposes window.MirageSeal to the page.
import { sealOrder, fromB64, toHex, keyId, SCHEME, ENVELOPE_BYTES } from "./core.mjs";

const ready = fetch("matcher.pub.json", { cache: "no-cache" })
  .then(r => { if (!r.ok) throw new Error(`matcher key ${r.status}`); return r.json(); })
  .then(k => {
    const publicKey = fromB64(k.publicKey);
    if (publicKey.length !== 1216 || keyId(publicKey) !== k.kid) throw new Error("matcher key is corrupt");
    return { publicKey, kid: k.kid };
  });

window.MirageSeal = {
  scheme: SCHEME,
  bytes: ENVELOPE_BYTES,
  ready: ready.then(k => k.kid),
  /** Seal { pair, side, price, size } on this device. Resolves to { hex, bytes, kid }. */
  async seal(order) {
    const { publicKey, kid } = await ready;
    const env = sealOrder(order, publicKey);
    return { hex: toHex(env), bytes: env.length, kid };
  },
};
window.dispatchEvent(new Event("mirageseal"));
