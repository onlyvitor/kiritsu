# Project Status — kiritsu

**Phase:** Planning Complete — implementation in progress
**Last updated:** 2026-12-11
**Active feature:** `users-tests-rewrite` — rewrite all user-related tests to match current code (numeric `version` optimistic lock, specs moved into `__tests__/`). Scope confirmed by user: entity + service + controller specs rewritten, plus NEW PrismaUserRepository spec (mocked `db`). Strategy: ADR-001.

## Current state

- NestJS 12 (ESM) + Prisma 8 RC (`@prisma/orm-postgres`, contract-based) + Vitest 4 (globals) + TS 6.
- Modules: `users` (layered: domain / application / repository), `organizations` (domain entities + flat controller/service), `shared` kernel, `prisma` contract/db.
- Uncommitted WIP in working tree: `User.version` refactored from `Date` (updatedAt snapshot) to `number` (counter, starts at 1, repository bumps +1 on update). Touches `user.entity.ts`, `prisma-user.repository.ts`, `src/prisma/contract.*`.

## Test suite baseline (2026-12-11, `npm test`)

- 10 files: 8 pass, 2 fail. 35 tests: 33 pass, 2 fail.
- `src/users/domain/entities/__tests__/user.entity.spec.ts`: 2 failures — still asserts Date-based `version` semantics; `fromPersistence` calls missing required `version` prop (2 TS errors).
- `src/users/application/__tests__/users.service.spec.ts`: file fails to load — moved into `__tests__/` without adjusting relative imports (11 TS2307 errors). Helper also missing `version`.
- `src/users/application/__tests__/users.controller.spec.ts`: passes (imports were adjusted).
- `PrismaUserRepository`: no test coverage at all.

## Task progress

| Task | Status |
|------|--------|
| Discovery Protocol | done |
| Clarify scope of "todos os testes user" | done — full module + new repository spec |
| 1. Rewrite entity spec | in progress |
| 2. Rewrite service spec | pending |
| 3. Rewrite controller spec | pending |
| 4. New repository spec | pending |
| 5. Verify (test + typecheck + lint) | pending |

## Blockers

- None.