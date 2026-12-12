# Architect — users-tests-rewrite (light design)

Test boundaries mirror the module's layers (see ADR-001):

```
controller.spec  ── mocks UsersService            (delegation only)
service.spec     ── mocks UserRepository contract (orchestration + exception translation)
entity.spec      ── no mocks                    (invariants, pure domain)
repository.spec  ── vi.mock prisma/db.js        (ORM contract: optimistic lock, error codes)
```

- No test crosses two boundaries: service tests never see Prisma shapes; repository tests never see DTOs.
- The `version` invariant is asserted at both ends: entity (never mutates in memory) and repository (guards with loaded value, writes +1).
- Shared fixtures stay local to each spec (no cross-spec helper module) — matches existing convention.