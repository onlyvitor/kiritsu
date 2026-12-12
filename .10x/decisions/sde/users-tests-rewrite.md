# SDE — users-tests-rewrite

## What was built (2026-12-11)

Tests only — no production code touched; the uncommitted `version` refactor was left as-is.

| File | Action | Tests |
|------|--------|-------|
| `src/users/domain/entities/__tests__/user.entity.spec.ts` | rewritten | 20 |
| `src/users/application/__tests__/users.service.spec.ts` | rewritten (imports fixed for `__tests__/` depth, `version` added to helper) | 27 |
| `src/users/application/__tests__/users.controller.spec.ts` | rewritten (per-endpoint, delegation + result pass-through) | 6 |
| `src/users/repository/__tests__/prisma-user.repository.spec.ts` | **new** (`vi.hoisted` + `vi.mock` of `prisma/db.js`) | 12 |

## Implementation notes / deviations

- Repository mock surface kept minimal: `user.where → {delete, first}` (reads/delete) and a separate transaction chain `txUser.where → {update}` so the optimistic-lock path is asserted on `tx`, mirroring the real code path. `beforeEach` uses `vi.resetAllMocks()` then re-establishes `where` return values and `transaction(cb) → cb(tx)` (reset wipes implementations, clear would leak `mockResolvedValue` between tests).
- Entity spec: `it.each` for the three empty-field rejections; boundary tests at exactly 30 username chars; failure paths assert state (incl. `updatedAt`) unchanged; version invariant test applies all four mutations and asserts `version` frozen at the loaded value.
- Service spec additions beyond the old coverage: create maps domain validation → `InvalidUserDataException`; response DTO leaks neither `passwordHash` nor `version`; findAll empty; username-only update skips email check and leaves email/hash untouched; update `NOT_FOUND` → `UserNotFoundException`; non-`DomainException` repository errors propagate by identity.
- All four files formatted with the project Prettier config (`singleQuote`, `trailingComma: all`).

## Tech debt / follow-ups (not done here)

- Real-DB integration/e2e coverage for the repository (mock drift risk per ADR-001).
- `version` column migration + backfill for existing rows (DBA noted; production concern, out of test scope).
- DTO validation rules (class-validator) have no direct tests; HTTP-layer behavior untested until e2e.