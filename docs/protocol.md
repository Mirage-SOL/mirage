# Pool protocol (draft)

The code is in `programs/mirage`. It does not compile yet and must not hold real funds.

## Deposit

The user submits a commitment, and one denomination moves into the vault.

## Spend

A nullifier is revealed and the note is marked spent.

## Withdraw

A proof should be verified before funds are released.

## Known gaps

- `verify_proof` is a placeholder. It checks the proof's length and accepts any 256-byte input.
- The pool authority must sign every withdrawal, so withdrawals depend on that key.
- `transfer` does not check that the caller owns the note, and does not tie the nullifier to it.
- `withdraw` does not record its nullifier, so nothing stops a repeat withdrawal.
- There is no Merkle tree yet, so `root` is not checked against anything.
