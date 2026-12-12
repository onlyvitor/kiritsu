# QA — users-tests-rewrite

## Verification results (2026-12-11)

- `npm test`: **11 files / 88 tests, all passing** (baseline: 10 files / 35 tests, 2 files failing).
  - user entity 20, users service 27, users controller 6, prisma-user repository 12 (new); organizations + app specs unchanged and green.
- `npx tsc --noEmit`: **0 errors** (baseline: 13, all in the stale user specs).
- `npm run lint` (oxlint type-aware): no findings in changed files; only 2 pre-existing warnings in `organizations.service.ts` scaffold (untouched).
- Prettier: all four specs formatted with project config.

## Coverage assessment

- Entity: creation defaults (role USER, version 1, UUIDv7), all validation branches (empty fields, username length boundary 30/31), every `change*` success + failure with state-integrity assertions, `fromPersistence` fidelity, version/createdAt invariants under mutation.
- Service: all CRUD paths, UUIDv7 gate (invalid + wrong-version UUID), email uniqueness (create + update, self-email exemption), scrypt hashing (create + update), domain→HTTP exception translation (CONFLICT, NOT_FOUND, validation), unexpected-error pass-through, DTO secret exclusion.
- Repository: create payload incl. version, row→entity mapping, findAll/findById/findByEmail (hit + miss), optimistic-lock where-clause + version bump in transaction, CONFLICT/NOT_FOUND/CORRUPTION branches.

## Gaps (known, accepted for this task)

- No real-DB tests: SQL semantics, constraints and transaction isolation unverified (ADR-001 trade-off).
- DTO decorator validation and HTTP status codes only exercised at unit level via exception hierarchy; e2e users flows still absent.

## Security note

- Diff is tests-only; no production code, auth surface or data flow changed → no security review required for this change. Specs assert password hashing (never raw storage) and DTO non-leakage of `passwordHash`/`version`, which reinforces the existing security posture.