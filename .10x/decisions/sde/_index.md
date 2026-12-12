# SDE — Index

## Active features
- `users-tests-rewrite` — rewrite user tests (senior-engineer guiding; implementation pending scope confirmation)

## What's built so far [DISCOVERED]
- Users: full vertical slice — entity + unit tests, repository contract, Prisma repository (findAll/findById/findByEmail/create/update/delete, optimistic lock), service (CRUD, email uniqueness, scrypt hashing, exception mapping), controller, module wiring, DTOs, application exceptions.
- Organizations: domain entities (Organization, OrganizationGroup, members) + unit tests, repository contract, scaffolded controller/service/module.
- Shared kernel: DomainException, Repository contract, NotNullException.
- App shell: main.ts, AppModule with ObserveModule, e2e scaffold (`test/app.e2e-spec.ts`, `vitest.config.e2e.ts`).

## Current WIP (uncommitted)
- `version` Date→number refactor across entity/repository/prisma contract; specs not yet updated (entity spec stale, service spec imports broken after move to `__tests__/`).