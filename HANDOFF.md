# Handoff

The state of this repo for whoever works on it next. Rewrite it at the end of a working session; keep it under one screen.

Last updated: 2027-01-02

## Status

M0 is done: the Node.js and TypeScript project, its local checks, CI and security workflows, and templates. The relay code so far is `src/transfer-id.ts`, the SEP-1 client, `src/stellar-toml.ts` (`fetchAnchorInfo`), the SEP-10 client, `src/sep10.ts` (`signIn`), and the SEP-31 status client, `src/sep31.ts` (`fetchStatus`). Recordings are in `test/recordings/testanchor/`; SEP-31 success answers come from the spec's examples (`docs/DECISIONS.md`, 2027-01-02). There is no server yet, and no route in `docs/API.md` is implemented.

## Next step

The Postgres store, its migrations and the transfer state machine in `docs/API.md`, every transition stored with time and cause, with tests.

## Things that will bite you

- A stock SEP-31 anchor never reports `completed` for money still in the escrow. M2 runs against our own test anchor (`docs/DECISIONS.md`, 2026-12-21).
- `package.json` overrides `axios` to 1.23.0 because `@stellar/stellar-sdk` 17.5.0 pins a version with a high advisory. Drop the override when the SDK moves past it.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
