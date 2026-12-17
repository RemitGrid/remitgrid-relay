# Architecture

RemitGrid has three repos.

| Repo | What it holds |
| --- | --- |
| remitgrid-contracts | The `escrow` Soroban contract |
| **remitgrid-relay** (this repo) | Watches the receiving anchor's SEP-31 status and calls `release` or `refund` |
| remitgrid-web | TypeScript SDK, public tracker page and testnet demo |

This repo watches the receiving anchor and drives the escrow.

| Component | What it does |
| --- | --- |
| Anchor clients | SEP-1 (`stellar.toml`), SEP-10 sign-in and SEP-31 transaction status, one module each, tested against recorded responses from `testanchor.stellar.org` |
| Watch list | Transfers to watch, accepted only if the escrow already holds them as `Locked` |
| Poller | Reads each watched transfer's anchor status and calls `release` or `refund` |
| Store | Postgres: every state change with its time and cause |

## Trust boundaries

- The relay holds the escrow **operator** key. With it, it can only release to the receiving account the sender chose, or refund the sender. It cannot redirect funds.
- The anchor is trusted to report status truthfully; a lying anchor is the main risk and goes in the threat model (M4).
- `POST /watch` is public: it cannot move money, and it is checked against the contract before it is accepted.

## State per transfer

`watching → completed → released`, or `watching → rejected → refunded`, or `watching → expired` (the sender refunds on-chain).
