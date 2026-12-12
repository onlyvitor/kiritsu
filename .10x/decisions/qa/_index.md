# QA — Index

## Active features
- `users-tests-rewrite` — verified 2026-12-11: 11 files / 88 tests green, tsc clean. See `users-tests-rewrite.md`.

## Test landscape [DISCOVERED]
- Runner: Vitest 4, `globals: true`, include `**/*.spec.ts`, tsconfig path aliases resolved. Coverage: `@vitest/coverage-v8` (`npm run test:cov`). E2E: separate config + supertest.
- Baseline 2026-12-11: 10 files / 35 tests — 8 files pass; entity spec 2 failures (Date-version semantics); service spec fails to load (broken relative imports after move into `__tests__/`); controller spec passes.
- Coverage gaps: `PrismaUserRepository` (0 tests — optimistic lock, CORRUPTION guard, row→entity mapping), `passwordHasher` (covered indirectly via service specs), DTO validation rules (no direct tests), e2e users flows (none).
- Typecheck (`tsc --noEmit`): 13 errors, all in the two stale user spec files.

## Update 2026-12-11 (users-tests-rewrite)
- Repository now covered (12 tests, mocked db); user specs aligned with numeric `version`; suite 88 tests green, tsc 0 errors. Remaining gaps: real-DB/e2e coverage, DTO decorator validation.