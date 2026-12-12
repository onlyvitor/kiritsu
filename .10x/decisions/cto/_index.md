# CTO — Index

## Active features
- `users-tests-rewrite` — align user test suite with current domain code (in progress, senior-engineer)

## Cross-cutting observations
- [DISCOVERED] Stack: NestJS 12 (ESM-only packages), TypeScript 6, Prisma 8 RC (`@prisma/orm-postgres` + contract emit), Vitest 4, oxlint (type-aware), Prettier. Observability via `@nestjs/observe` (ObserveModule).
- [DISCOVERED] Product direction (SPEC.md, git log): multi-tenant organization management — users, organizations, groups, memberships; role split between system role (User) and organization role (memberships).
- [DISCOVERED] No CI configuration found in repo; scripts only (`npm test`, `test:e2e`, `lint`, `build`).