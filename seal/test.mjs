// node test.mjs: round trip, tamper and length checks for the order seal.
import assert from "node:assert/strict";
import { keygen, sealOrder, openOrder, ENVELOPE_BYTES } from "./core.mjs";

const { publicKey, secretKey } = keygen();
const other = keygen();
const order = { pair: "SOL/USDC", side: "BID", price: 148.3, size: 2400, t: 1 };
let n = 0;
const test = (name, fn) => { fn(); n++; console.log("  ok  " + name); };

test("round trip", () => assert.deepEqual(openOrder(sealOrder(order, publicKey), secretKey, "SOL/USDC"), { v: 1, ...order }));
test("two seals of one order differ", () => assert.notDeepEqual(sealOrder(order, publicKey), sealOrder(order, publicKey)));
test("length never depends on price or size", () => {
  const a = sealOrder({ ...order, price: 1, size: 1 }, publicKey);
  const b = sealOrder({ ...order, price: 123456.789012, size: 98765432.1 }, publicKey);
  assert.equal(a.length, ENVELOPE_BYTES); assert.equal(b.length, ENVELOPE_BYTES);
});
test("wrong key can't open", () => assert.throws(() => openOrder(sealOrder(order, publicKey), other.secretKey, "SOL/USDC")));
test("pair can't be swapped", () => assert.throws(() => openOrder(sealOrder(order, publicKey), secretKey, "BONK/USDC")));
test("any flipped byte is rejected", () => {
  const env = sealOrder(order, publicKey);
  for (const i of [0, 5, 600, 1125, 1150, ENVELOPE_BYTES - 1]) {
    const bad = env.slice(); bad[i] ^= 1;
    assert.throws(() => openOrder(bad, secretKey, "SOL/USDC"), `byte ${i}`);
  }
});
test("bad orders are refused", () => {
  assert.throws(() => sealOrder({ ...order, price: 0 }, publicKey));
  assert.throws(() => sealOrder({ ...order, side: "BUY" }, publicKey));
  assert.throws(() => sealOrder({ ...order, pair: "<x>" }, publicKey));
});
console.log(`${n} passed · envelope ${ENVELOPE_BYTES} bytes`);
