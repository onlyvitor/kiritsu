# QA — Index

## Active features
- `users-tests-rewrite`

## Test landscape [DISCOVERED]
- Runner: Vitest 4, `globals: true`, include `**/*.spec.ts`, tsconfig path aliases resolved. Coverage: `@vitest/coverage-v8` (`npm run test:cov`). E2E: separate config + supertest.
- Baseline 2026-12-11: 10 files / 35 tests — 8 files pass; entity spec 2 failures (Date-version semantics); service spec fails to load (broken relative imports after move into `__tests__/`); controller spec passes.
- Coverage gaps: `PrismaUserRepository` (0 tests — optimistic lock, CORRUPTION guard, row→entity mapping), `passwordHasher` (covered indirectly via service specs), DTO validation rules (no direct tests), e2e users flows (none).
- Typecheck (`tsc --noEmit`): 13 errors, all in the two stale user spec files.