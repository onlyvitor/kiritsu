# Senior Engineer — Index

## Active features
| Slug | Description | Status |
|------|-------------|--------|
| `users-tests-rewrite` | Rewrite all user-related tests to match current code (numeric version, `__tests__/` layout) | done 2026-12-11 — 88 tests green |

## Cross-cutting principles
- Test behavior, not implementation: entity specs assert invariants and state transitions; service specs assert orchestration outcomes and exception translation with a mocked repository contract.
- Follow existing patterns: Vitest globals, `vi.fn()`, Nest TestingModule for service/controller, fake timers for `updatedAt` assertions.
- Keep the uncommitted `version` refactor untouched — tests adapt to the code, not the reverse.