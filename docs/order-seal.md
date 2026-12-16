# Order seal, v1

Code: [`seal/core.mjs`](../seal/core.mjs)

## Envelope

| Bytes | Content |
| --- | --- |
| 0 | Version, `0x01` |
| 1 to 1120 | X-Wing ciphertext (1,120 bytes) |
| 1121 to 1144 | XChaCha20-Poly1305 nonce (24 bytes) |
| 1145 to 1320 | Encrypted order, padded to 160 bytes, plus the 16-byte tag |

Total: 1,321 bytes.

## Sealing

1. Encapsulate to the matcher's X-Wing public key to get a shared secret.
2. Derive a 32-byte key with HKDF-SHA256, info `mirage/order-seal/v1`.
3. Write the order as JSON, prefix its length in 2 bytes, and pad with zeros to 160 bytes.
4. Encrypt with XChaCha20-Poly1305. Associated data: `mirage/order-seal/v1|<pair>`.

Opening runs the same steps in reverse. It fails if any byte changed, if the key is wrong, or if the pair
does not match.
