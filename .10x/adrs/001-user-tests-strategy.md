# ADR-001: User test suite — mock at contract boundaries, keep the unit suite DB-free

**Status:** Accepted
**Date:** 2026-12-11
**Feature:** users-tests-rewrite
**Author:** 10x-Team (Senior Engineer + QA)

## Context

The uncommitted `version` refactor (Date snapshot → integer counter) left the user test suite behind: the entity spec asserts Date semantics, the service spec broke its relative imports when moved into `application/__tests__/`, and `PrismaUserRepository` — which now carries the optimistic-lock write path — has zero coverage. `src/prisma/db.ts` builds a real Postgres client at import time from `DATABASE_URL`, so any spec importing the repository transitively needs a database unless the module is mocked.

## Decision

Rewrite all user specs as fast unit tests, mocking at the existing contract boundaries and following the suite's current patterns (Vitest globals, `vi.fn()`, Nest `TestingModule` for service/controller, fake timers for `updatedAt`):

- Entity spec: plain instantiation, no mocks; asserts invariants (validation, UUIDv7, `version` starts at 1 and never mutates, `updatedAt` bumps, `createdAt` frozen).
- Service spec: mock the `UserRepository` contract via `USER_REPOSITORY` token; real scrypt hashing; asserts orchestration and exception translation.
- Controller spec: mock `UsersService`; asserts delegation and result pass-through.
- Repository spec (new): `vi.mock('.../prisma/db.js')` with `vi.hoisted` mocks for `db.orm.public.User` and `db.transaction`; asserts the optimistic-lock contract (`where({id, version})`, write `version+1`), CONFLICT/NOT_FOUND translation and the CORRUPTION role guard.

## Alternatives Considered

| Alternative | Pros | Cons | Why Not |
|-------------|------|------|---------|
| Integration tests against real Postgres for the repository | Exercises real ORM/SQL semantics | Needs DATABASE_URL + running DB in the unit suite; slow; environment coupling | Unit suite must run anywhere; e2e config already exists separately for real-DB flows |
| Cover the repository only through e2e tests | No mocking of ORM shapes | Optimistic-lock conflict paths are hard to trigger deterministically over HTTP; leaves the unit suite red | Conflict/CORRUPTION branches need direct, deterministic coverage |

## Consequences

### Positive
- `npm test` stays fast, deterministic and DB-free; all four layers of the users module covered.
- Tests assert the lock contract explicitly, so a regression in `where({id, version})` fails loudly.

### Negative
- Repository tests couple to the ORM call shape (where/update payloads); an ORM API change requires updating them.
- Real SQL behavior (constraints, transaction isolation) remains unverified until e2e/integration coverage is added.

### Risks
- Mock drift: the mocked `db` shape could diverge from the real client. Mitigation: keep mocks minimal (only the surface the repository uses) and add e2e coverage later.

## Dependencies
- Assumes the working-tree `version: number` refactor is the intended direction (tests adapt to code, not the reverse).