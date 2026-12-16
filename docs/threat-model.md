# Threat model

## Order seal

| Threat | Covered? |
| --- | --- |
| A bot reads price or size from a sealed order | Yes |
| An order is stored now and cracked by a quantum computer later | Yes, while ML-KEM-768 or X25519 holds |
| The envelope's length hints at the order | Yes, every envelope is 1,321 bytes |
| A sealed order is changed, or moved to another pair | Yes, opening it fails |
| The matcher reads orders | **No.** It holds the secret key |
| The matcher's key is stolen | **No.** Every order sealed to that key can be opened |
| A sealed order is sent twice | **No.** The matcher has to reject repeats |
| Timing, wallet or network address links an order to a person | **No** |
| A quantum computer forges a wallet signature | **No.** Solana uses Ed25519 |

## Pool program

Draft only, with no protections to rely on yet. The gaps are listed in [protocol.md](protocol.md).
