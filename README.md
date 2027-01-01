# remitgrid-relay

Watches a receiving anchor's SEP-31 transaction status and calls the RemitGrid escrow contract: `release` when the anchor completes the transfer, `refund` when it rejects it.

## Status

Just started (December 2026). There is no server to run yet: the project setup, its checks, the transfer id function, the SEP-1 (`stellar.toml`) client and the SEP-10 sign-in client are in place. The API is designed first in [docs/API.md](docs/API.md); the relay itself is milestone M2. See [remitgrid-contracts](https://github.com/RemitGrid/remitgrid-contracts) for the escrow.

## Quick start

Requirements: Node.js 24 or later.

```bash
git clone https://github.com/RemitGrid/remitgrid-relay.git
cd remitgrid-relay
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

## Docs

[API](docs/API.md) · [PRD](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Licence

Apache-2.0. See [LICENSE](LICENSE).
