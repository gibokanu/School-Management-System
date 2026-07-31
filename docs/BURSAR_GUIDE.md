# Bursar Guide - v1.0 RC1

## Responsibilities

- Maintain fee structures and approved charges.
- Record full and partial payments.
- Issue immutable receipts.
- Review balances, student statements and collection reports.

## Payment Rules

- Every payment creates a ledger entry and receipt.
- Receipt numbers are immutable and never reused.
- Payments cannot exceed outstanding balance.
- Repeated payment submissions must include the same `Idempotency-Key` to avoid duplicate receipts.
- Posted payments are not edited.

## Daily Close

1. Review daily collections.
2. Compare receipts against cash, bank or mobile-money records.
3. Export daily collection report.
4. Report unresolved differences to the school administrator.
