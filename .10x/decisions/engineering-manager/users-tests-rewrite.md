# Engineering Manager — users-tests-rewrite

## Task breakdown (sequenced)

| # | Task | Est. | Depends on |
|---|------|------|------------|
| 1 | Rewrite entity spec (numeric version, boundaries, invariants) | 30 min | — |
| 2 | Rewrite service spec (imports, version helper, added coverage) | 45 min | 1 (shared understanding of version semantics) |
| 3 | Rewrite controller spec (per-endpoint delegation + pass-through) | 15 min | — |
| 4 | New PrismaUserRepository spec (mocked db, lock contract) | 45 min | — |
| 5 | Verify: `npm test`, `tsc --noEmit`, lint | 15 min | 1–4 |

## Risks
- Mocking the `db` singleton: hoisting pitfalls (`vi.hoisted` required) and mock-state leakage between tests (`resetAllMocks` + re-establish base implementations each test).
- Do not touch production code or the uncommitted `version` refactor — tests only.

## Definition of done
- Full suite green (11 files), typecheck clean, no lint errors in changed files; behavior coverage per ADR-001.