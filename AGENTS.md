# Working in remitgrid-relay

For anyone changing this repo, person or coding agent.

## Read first

1. `HANDOFF.md`: where things stand and the next step.
2. `docs/API.md`: routes, errors and the transfer state machine.
3. `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`.

## Local checks (all must pass before a pull request)

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

## Rules

- Change `docs/API.md` first, then the code, then the tests.
- Check everything that arrives from a request, the anchor or the network before using it.
- Amounts are strings or `bigint` in the asset's smallest unit, never floats.
- Test anchor clients against recorded responses, not live servers.
- No secrets, keys, `.env` files or build output in the repo. Never log a key or token. Testnet only.
- A new dependency needs a one-line reason in the pull request.
- One logical change per pull request, in Conventional Commits.
