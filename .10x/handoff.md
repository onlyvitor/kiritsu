# Handoff

## Current Handoff — Senior Engineer → SDE (feature: users-tests-rewrite)

Scope confirmed: rewrite entity/service/controller specs + create `src/users/repository/__tests__/prisma-user.repository.spec.ts`. Implementation approach per task: `.10x/decisions/senior-engineer/users-tests-rewrite.md`. Strategy + alternatives: `.10x/adrs/001-user-tests-strategy.md`. Task order: `.10x/decisions/engineering-manager/users-tests-rewrite.md`.

Constraints: tests only — do not modify production code or the uncommitted `version` refactor. Verify with `npm test`, `npx tsc --noEmit`, `npm run lint`. Repository spec must `vi.mock` `src/prisma/db.js` (real client needs DATABASE_URL at import); use `vi.hoisted` + `resetAllMocks` per test.

## Handoff History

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