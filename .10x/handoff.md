# Handoff

## Current Handoff — SDE → user review (feature: users-tests-rewrite, DONE)

All four user spec files rewritten/created and verified: 11 files / 88 tests green, `tsc --noEmit` 0 errors, lint clean on changed files, Prettier applied. What was built: `.10x/decisions/sde/users-tests-rewrite.md`; verification + remaining gaps: `.10x/decisions/qa/users-tests-rewrite.md`; strategy: `.10x/adrs/001-user-tests-strategy.md`.

Committed 2026-12-11 at the user's request: `4674642` (version counter refactor + entity spec), `48b37bc` (application specs move/rewrite), `d204140` (repository spec). Working tree clean; suite green on the committed tree.

For the user:
- Before deploy: the new `version Int` column needs a migration/backfill; `prisma-user.repository.ts:30` is over Prettier width (committed as-is, deliberately untouched).
- Follow-ups: real-DB/e2e coverage for the repository, DTO validation tests.

## Handoff History

### Senior Engineer → SDE (2026-12-11)
Scope confirmed (full module + new repository spec). Approach per task in `.10x/decisions/senior-engineer/users-tests-rewrite.md`; constraints: tests only, `vi.mock` the db singleton, verify with test/tsc/lint. Executed as planned.

### Discovery → Senior Engineer (2026-12-11)

**Request:** "reescreva TODOS os testes para a entidade user" (via /senior-engineer).

**Key files:**
- Entity: `src/users/domain/entities/user.entity.ts` — `version: number` now (create → 1; `fromPersistence` takes `version`); mutations bump `updatedAt` only, never `version`.
- Service: `src/users/application/users.service.ts` — UUIDv7 regex gate, email uniqueness, scrypt `hashPassword`, maps `DomainException` → HTTP exceptions (`CONFLICT`→UserWasModified, `NOT_FOUND`→UserNotFound, domain validation→InvalidUserData).
- Repository: `src/users/repository/prisma-user.repository.ts` — optimistic lock `where({id, version})`, sets `version+1`; `toUser` throws `DomainException('CORRUPTION')` on invalid role. No tests exist.
- Specs: entity `src/users/domain/entities/__tests__/user.entity.spec.ts` (stale version assertions); service/controller `src/users/application/__tests__/*.spec.ts` (service imports broken after move).
- Test runner: Vitest 4, `globals: true`, include `**/*.spec.ts`, tsconfigPaths. Mocks are `vi.fn()`. ESM: relative imports end in `.js`.

**Gotchas:**
- `src/prisma/db.ts` builds a real postgres client at import time (`DATABASE_URL`); repository tests must `vi.mock` that module.
- Working tree has uncommitted version refactor — do not revert or commit source changes as part of test work without asking.
- Old spec paths `src/users/application/users.{service,controller}.spec.ts` are deleted (git D); replacements live in `__tests__/` (untracked).