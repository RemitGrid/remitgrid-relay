# remitgrid-relay API

The relay's HTTP surface and transfer states. Change this file first, then the code, then the tests. Nothing here is implemented yet (milestone M2).

## Conventions

- JSON in and out. Times are ISO 8601 in UTC.
- `transfer_id` is 64 lowercase hex characters: `sha256(anchor_home_domain + "|" + anchor_transaction_id)`, the same value the escrow stores.
- One relay serves one receiving anchor, set in its configuration.
- No authentication: no request can move money by itself. Request bodies over 1 KB are refused.
- Any web origin may call these routes (CORS), so a browser app can use them.
- Errors look like `{ "error": { "code": "not_locked", "message": "..." } }`.

## What the relay assumes about the anchor

The anchor treats a `Locked` escrow transfer as the sender's funding, after checking its asset, amount and `receiving_account`. A SEP-31 anchor that only watches for a direct Stellar payment would wait for money that arrives at `release`, and never report `completed`. Milestone M2 is therefore tested against a test anchor written for this project (`tools/test-anchor`), which reads the escrow; see `docs/DECISIONS.md`, 2026-12-21.

## What the relay reads from the anchor

**SEP-1.** `https://<anchor home domain>/.well-known/stellar.toml`. The home domain is a bare host name. The relay refuses the file, and reads nothing else from the anchor, unless all of this holds:

- it answers 200 within 10 seconds, without a redirect, and is at most 100 KB of valid TOML;
- `NETWORK_PASSPHRASE` is the testnet passphrase;
- `SIGNING_KEY` is a Stellar account id (`G…`);
- `WEB_AUTH_ENDPOINT` and `DIRECT_PAYMENT_SERVER` are `https` URLs.

**SEP-10.** The relay signs in at `WEB_AUTH_ENDPOINT` with the Stellar account that creates the SEP-31 transactions, because an anchor shows a transaction only to the account that created it. It asks `GET ?account=…&home_domain=…` for a challenge and signs it only if all of this holds:

- the answer is 200 within 10 seconds, without a redirect, is at most 100 KB, and any `network_passphrase` in it is the testnet one;
- the challenge is a transaction with sequence number 0 whose source is `SIGNING_KEY`, signed by that key, with a time limit that has not passed, and no memo;
- every operation is `manageData`; the first is named `<anchor home domain> auth` and belongs to the relay's account; the others belong to `SIGNING_KEY` (except `client_domain`);
- a `web_auth_domain` operation, if present, names the endpoint's host.

A challenge with sequence number 0 can never be submitted to the network, so signing it moves no money. The relay then sends `POST {"transaction": "…"}` and keeps the `token` from a 200 answer. It never logs the key or the token.

**SEP-31.** The relay reads a transaction with `GET <DIRECT_PAYMENT_SERVER>/transactions/:id` and the SEP-10 token. It uses only `transaction.status`, and only if all of this holds:

- the answer is 200 within 10 seconds, without a redirect, and is at most 100 KB;
- `transaction.id` is the id that was asked for;
- `transaction.status` is a lowercase word (`a-z` and `_`, at most 40 characters).

Any other answer, including 404, is a failed call.

## `POST /watch`

Ask the relay to watch a locked transfer.

```json
{ "transfer_id": "9f2c…", "anchor_tx_id": "82fhs729f63dh0v4" }
```

The relay checks the body, checks that `transfer_id` is the hash of its anchor's home domain and `anchor_tx_id`, then reads the escrow's `get`. It accepts only a `Locked` transfer that has not expired.

| Status | Code | When |
| --- | --- | --- |
| 201 | | now watching; body as in `GET /transfers/:id` |
| 200 | | already watched; same body |
| 400 | `invalid_request` | a field is missing or malformed |
| 422 | `id_mismatch` | `transfer_id` is not the hash for this anchor and `anchor_tx_id` |
| 422 | `not_found` | the escrow has no such transfer |
| 422 | `not_locked` | it is already released or refunded |
| 422 | `expired` | `expires_at` has passed; the sender can refund it |
| 503 | `unavailable` | the relay cannot read the escrow or its store; try again |

## `GET /transfers/:id`

`:id` is a `transfer_id`. The anchor's own transaction id is never returned.

```json
{
  "transfer_id": "9f2c…",
  "state": "released",
  "anchor_status": "completed",
  "expires_at": "2027-01-09T12:00:00Z",
  "tx_hash": "3a7b…",
  "history": [
    { "state": "watching", "at": "2027-01-08T12:00:00Z", "cause": "registered" },
    { "state": "completed", "at": "2027-01-08T12:03:10Z", "cause": "anchor status completed" },
    { "state": "released", "at": "2027-01-08T12:03:18Z", "cause": "release confirmed" }
  ]
}
```

`anchor_status` is the last SEP-31 status read, or `null`. `tx_hash` is the relay's confirmed `release` or `refund`, or `null`.

| Status | Code | When |
| --- | --- | --- |
| 200 | | found |
| 400 | `invalid_request` | `:id` is not 64 hex characters |
| 404 | `not_found` | the relay is not watching it |

## `GET /health`

```json
{ "status": "ok", "checks": { "store": "ok", "rpc": "ok", "anchor": "ok" } }
```

200 when every check is `ok`; otherwise 503 with `status` `degraded` and the failing checks as `error`.

## State machine

```mermaid
stateDiagram-v2
  [*] --> watching
  watching --> completed: anchor says completed
  completed --> released: release confirmed
  watching --> rejected: anchor says error, expired or refunded
  rejected --> refunded: refund confirmed
  watching --> expired: expires_at passed
  completed --> expired: expires_at passed before release
  expired --> refunded: sender refunded on chain
```

- Every transition is stored with its time and cause.
- Any other anchor status, or a failed anchor or RPC call, changes nothing; the relay tries again.
- The escrow is the authority. If `get` already shows `Released` or `Refunded`, the relay moves to that state and sends nothing.
- `rejected` is still refunded by the relay after `expires_at`, unless the sender got there first.
- `released` and `refunded` are final.
