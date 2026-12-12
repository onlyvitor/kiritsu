# DBA — Index

## Active features
- `users-tests-rewrite`

## Observations [DISCOVERED]
- Prisma 8 RC, contract-first: `src/prisma/contract.prisma` → `contract.json` / `contract.d.ts` via `npm run contract:emit`. Postgres (`@prisma/orm-postgres`), `db` singleton in `src/prisma/db.ts` reads `DATABASE_URL`.
- `User` table: id (uuid), email, username, systemRole, passwordHash, createdAt/updatedAt (temporal), `version Int` (just added, uncommitted), relations to OrganizationMember / OrganizationGroupMember.
- Optimistic lock: `update` runs in a transaction, `where({id, version})`, writes `version+1`; no row matched → `DomainException(..., 'CONFLICT')`. `delete` no-row → `'NOT_FOUND'`.
- `migrations/` folder exists; version column addition will need a migration + backfill default for existing rows (not yet addressed in working tree).