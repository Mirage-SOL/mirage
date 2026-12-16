# Architecture

The planned path of an order. Only step 2 works today.

1. **Shield.** SOL or USDC moves into a private balance. Draft: `programs/mirage`.
2. **Seal.** The order is encrypted on the trader's device. Works: `seal/`.
3. **Match.** The matcher opens sealed orders and pairs the ones that cross. Not built.
4. **Settle.** Matched orders settle on Solana in the same private balances. Not built.
5. **Reveal.** Only the buyer and seller see the fill. Not built.

## Pool program (draft)

- The pool account holds the authority, denomination and fee.
- A deposit moves one denomination into the vault and records a commitment.
- A transfer marks a note as spent and records a nullifier.
- A withdrawal pays out the denomination minus a fee in basis points. The fee stays in the vault.

See [protocol.md](protocol.md) for what is missing.
