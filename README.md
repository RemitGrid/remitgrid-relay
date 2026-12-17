# remitgrid-relay

Watches a receiving anchor's SEP-31 transaction status and calls the RemitGrid escrow contract: `release` when the anchor completes the transfer, `refund` when it rejects it.

## Status

Just started (December 2026). Nothing runs yet. The API is designed first in `docs/API.md`; the relay itself is milestone M2. See [remitgrid-contracts](https://github.com/RemitGrid/remitgrid-contracts) for the escrow.

## Licence

Apache-2.0. See [LICENSE](LICENSE).
