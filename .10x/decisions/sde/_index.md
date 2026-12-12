# SDE — Index

## Active features
- `users-tests-rewrite` — done (2026-12-11): 3 user specs rewritten + new repository spec; 88 tests green. See `users-tests-rewrite.md`.

## What's built so far [DISCOVERED]
- Users: full vertical slice — entity + unit tests, repository contract, Prisma repository (findAll/findById/findByEmail/create/update/delete, optimistic lock), service (CRUD, email uniqueness, scrypt hashing, exception mapping), controller, module wiring, DTOs, application exceptions.
- Organizations: domain entities (Organization, OrganizationGroup, members) + unit tests, repository contract, scaffolded controller/service/module.
- Shared kernel: DomainException, Repository contract, NotNullException.
- App shell: main.ts, AppModule with ObserveModule, e2e scaffold (`test/app.e2e-spec.ts`, `vitest.config.e2e.ts`).

## Current WIP
- None — `version` Date→number refactor and the full user test rewrite committed on 2026-12-11 (`4674642`, `48b37bc`, `d204140`). Pending before deploy: migration/backfill for the `version Int` column.