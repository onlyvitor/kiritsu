# Architect — Index

## Active features
- `users-tests-rewrite` — test-suite alignment for the users module

## Cross-cutting observations
- [DISCOVERED] `users` module is layered DDD-lite:
  - `domain/` — `User` entity (private ctor, static `create`/`fromPersistence`, getters, change* methods), `SystemRole` enum, domain exceptions (`TooLongException`), repository contract (`UserRepository` + `USER_REPOSITORY` Symbol token).
  - `application/` — `UsersService` (orchestration, DTO mapping, exception translation), thin `UsersController`, DTOs (class-validator), application exceptions extending Nest HTTP exceptions, `passwordHasher` (scrypt).
  - `repository/` — `PrismaUserRepository` implements the contract against the shared `db` singleton; optimistic locking via integer `version`.
- [DISCOVERED] `organizations` module: domain entities with unit tests, but controller/service still flat at module root (users module was recently reorganized into layers — organizations likely follows).
- [DISCOVERED] `shared/` kernel: `DomainException(message, code)`, `ExceptionInterface`, `Repository<Entity>` contract, `NotNullException`.
- [DISCOVERED] Data flow: Controller → Service → (domain entity rules) → Repository contract → Prisma ORM. Service never touches Prisma directly; repository never leaks rows (maps to `User`).
- [DISCOVERED] Concurrency: optimistic lock. Uncommitted refactor moved lock token from `updatedAt` snapshot (Date) to integer `version` counter (create=1, update writes `version+1` guarded by `where({id, version})`).