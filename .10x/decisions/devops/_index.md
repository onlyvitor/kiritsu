# DevOps — Index

## Observations [DISCOVERED]
- No CI/CD config found (no .github/workflows, CircleCI, etc.). README badges are Nest starter boilerplate.
- Scripts: build/start via Nest CLI; `nest deploy` script present; lint = oxlint type-aware; tests = vitest (unit + e2e configs).
- Env: `.env` via dotenv (`DATABASE_URL`, `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` per AGENTS.md).
- Runtime: ESM (`"type": "module"`), prod entry `node dist/main`.