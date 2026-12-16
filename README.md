# Mirage

A private order book for Solana, in development. Limit orders are sealed on the trader's device with
post-quantum encryption, so bots can't read the price or size.

[Site](https://mirage-olive-one.vercel.app) · [X](https://x.com/solmirage)

Not affiliated with Mirage Protocol, which targets EVM yield tokens.

## The order seal

Sealed orders are meant to be public data, so anyone can store them today and try to open them later with
a quantum computer. The seal combines a classical and a post-quantum key exchange, so it holds as long as
either one does.

- Key exchange: X-Wing (X25519 + ML-KEM-768)
- Key derivation: HKDF-SHA256
- Cipher: XChaCha20-Poly1305, with the pair bound as associated data
- Size: every envelope is exactly 1,321 bytes, whatever the price or size

The cryptography comes from the [noble](https://paulmillr.com/noble/) libraries. The envelope format is in
[docs/order-seal.md](docs/order-seal.md).

### Run it

Needs Node.js 20.19 or newer.

```sh
cd seal
npm install
npm test
```

```js
import { keygen, sealOrder, openOrder } from "./core.mjs";

const { publicKey, secretKey } = keygen();
const envelope = sealOrder({ pair: "SOL/USDC", side: "BID", price: 148.2, size: 25 }, publicKey);
openOrder(envelope, secretKey, "SOL/USDC");   // the order again
```

`npm run keygen` makes a matcher key pair. The secret goes to `keys/`, which git ignores.

## What the seal does not cover

- Orders are sealed to the matcher's key, so whoever holds that key can read them.
- The pair is public, because it routes the order to a book.
- Solana wallet signatures are Ed25519, which is not post-quantum.

More in [docs/threat-model.md](docs/threat-model.md).

## What's next

1. A matcher that receives sealed orders, on devnet
2. Finish the pool program: real proof verification, then devnet
3. Settle matched orders through the pool
4. An audit, before any real funds

## License

MIT
