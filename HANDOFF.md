# Handoff

The state of this repo for whoever works on it next. Rewrite it at the end of a working session; keep it under one screen.

Last updated: 2026-12-24

## Status

M0 is done: the Node.js and TypeScript project, its local checks, CI and security workflows, and templates. The only relay code so far is `src/transfer-id.ts`. There is no server yet, and no route in `docs/API.md` is implemented.

## Next step

The SEP-1 client: read an anchor's `stellar.toml`, tested against recorded responses from `testanchor.stellar.org`.

## Things that will bite you

- A stock SEP-31 anchor never reports `completed` for money still in the escrow. M2 runs against our own test anchor (`docs/DECISIONS.md`, 2026-12-21).
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
