# Senior Engineer — users-tests-rewrite

**Scope (user-confirmed):** rewrite the 3 existing user specs + create repository tests (mocked `db`).

## Approach per task

### 1. `src/users/domain/entities/__tests__/user.entity.spec.ts` (rewrite)
- Organize by behavior: `create`, each `change*`, `fromPersistence`, version invariant.
- `create`: getters, `SystemRole.USER`, `version === 1`, `createdAt === updatedAt === now` (fake timers), UUIDv7 format + uniqueness; empty email/username/passwordHash → `NotNullException`; username > 30 → `TooLongException`; boundary: exactly 30 accepted.
- `change*`: success bumps `updatedAt` only (fake timers advance), `createdAt`/`version` frozen; failure throws before mutating (state unchanged assertions).
- `fromPersistence`: rehydrates as-is incl. `version` (required prop now), no re-validation.
- Version invariant: loaded `version` survives all four mutations (optimistic-lock token).

### 2. `src/users/application/__tests__/users.service.spec.ts` (rewrite)
- Fix all relative imports for the `__tests__/` depth (`../../../shared`, `../../domain`, `../dto`, `../exceptions`, `../users.service.js`); add `version` to the `persistedUser` helper.
- Keep existing behavior coverage; add: create maps domain validation → `InvalidUserDataException`; findAll empty list; update username-only leaves email/hash untouched and skips email check; update repository `NOT_FOUND` → `UserNotFoundException`; non-`DomainException` errors propagate unchanged; response DTO never exposes `passwordHash`/`version`.
- Real scrypt (pattern `^[0-9a-f]{32}:[0-9a-f]{128}$`), Nest TestingModule + `USER_REPOSITORY` mock, exception-hierarchy test kept.

### 3. `src/users/application/__tests__/users.controller.spec.ts` (rewrite)
- Same TestingModule pattern; organize per endpoint; assert exact delegation args (id stays a string) AND result pass-through (`resolves.toBe(serviceResult)`).

### 4. `src/users/repository/__tests__/prisma-user.repository.spec.ts` (new)
- `vi.hoisted` mock store + `vi.mock('../../../prisma/db.js')` so no real client is constructed; `beforeEach`: `vi.resetAllMocks()` then re-establish `where` chains and `transaction(cb) → cb(tx)`.
- Separate chains for `db.orm.public.User` (reads/create/delete) and the transaction's `User` (update) so the lock path is asserted on `tx`.
- Tests: create payload incl. `version` + row→entity mapping; findAll map/empty; findById/findByEmail where-clauses + null; update → `tx.where({id, version})`, payload `version+1`, null row → `DomainException` `CONFLICT`; delete null row → `NOT_FOUND`; invalid stored role → `CORRUPTION`.

## Review findings (pre-existing code, not changed by this task)
- `ResponseUserDTO` correctly omits `passwordHash`/`version`; service update returns the in-memory entity (repository update returns void) — consistent.
- `PrismaUserRepository.update` line 30 is long/unformatted vs Prettier style — left untouched (out of scope; user's WIP).

## Verification
- `npm test` (expect 11 files green), `npx tsc --noEmit` (0 errors), `npm run lint` on the new/changed specs.

## Outcome (2026-12-11)
- Implemented as planned, no deviations of substance: 11 files / 88 tests green, tsc 0 errors, lint clean on changed files, Prettier applied. Details: `.10x/decisions/sde/users-tests-rewrite.md`, `.10x/decisions/qa/users-tests-rewrite.md`.
- Review note for the user's WIP (not changed): `prisma-user.repository.ts:30` exceeds Prettier width; the `version Int` column still needs a migration/backfill before deploy.