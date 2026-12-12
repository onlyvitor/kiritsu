# Staff Engineer — Index

## Active features
- `users-tests-rewrite`

## Cross-cutting conventions [DISCOVERED]
- ESM everywhere: relative imports end in `.js`; `import.meta.dirname` not `__dirname`.
- Tests: Vitest with `globals: true` (no imports of describe/it/expect/vi needed), `vi.fn()` mocks, specs colocated in `__tests__/` folders next to the code under test.
- Unit-test style: Nest `Test.createTestingModule` for service/controller; plain instantiation for domain entities; `vi.useFakeTimers()` + `vi.setSystemTime` for time-dependent assertions; `afterEach(vi.useRealTimers)`.
- Exceptions: domain exceptions carry string codes (`NOT_NULL`, `TOO_LONG`, `CONFLICT`, `NOT_FOUND`, `CORRUPTION`); application exceptions extend Nest HTTP exceptions and are the only ones crossing the HTTP boundary.
- Entities: private constructor + static factories (`create` validates, `fromPersistence` rehydrates as-is), readonly identity fields, getters only.
- IDs: UUIDv7 (`randomUUIDv7()` from node:crypto); service validates ids against a UUIDv7 regex before repository access.
- DTOs: class-validator decorators; `UpdateUserDto = PartialType(CreateUserDto)`; `ResponseUserDTO.from(entity)` excludes passwordHash and version.
- Commits: conventional commits in English (`feat:`, `refactor:`, `docs:`), small focused steps on `main`.