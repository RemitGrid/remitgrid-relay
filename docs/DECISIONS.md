# Decisions

Architecture and product decisions for this repo, newest first. Add an entry whenever a choice is made that the PRD, SPEC or standards do not already settle. Never edit an old entry; if a decision changes, add a new entry that supersedes it.

## 2027-01-02: SEP-31 success answers are tested against the spec's examples

- Status: accepted
- Context: on 2027-01-02 `testanchor.stellar.org` listed no SEP-31 assets (`GET /info` answered `{"receive":{}}`) and refused every `POST /transactions` tried for SRT and USDC with `Asset [...] has no fields definition` or a similar 400. No transaction can be created there, so no successful status answer can be recorded.
- Options: wait for the public anchor; run a reference anchor locally; use the examples printed in SEP-31.
- Decision: the success tests use the SEP-31 examples, kept apart in `test/fixtures/sep31/`. Only the not-found answer is recorded.
- Reason: the examples define the shape the client reads, and our own test anchor (`tools/test-anchor`) will give real answers.
- Consequences: the client has not seen a successful answer from a live anchor. Record one from the test anchor when it exists.

## 2027-01-01: the relay signs in as the sending account

- Status: accepted
- Context: SEP-31 shows a transaction only to the account that authenticated when it was created, so the relay cannot read statuses with an account of its own.
- Options: the sender's business runs the relay and gives it that account's key; or anchors grant a separate read-only account, which SEP-31 does not define.
- Decision: the relay is run by the sending business and signs in with the account that creates its transactions. This key is separate from the escrow operator key.
- Reason: it works with the standard as written.
- Consequences: the relay holds a second secret, read from configuration. That account should hold no more funds than it needs.

## 2026-12-21: test against an escrow-aware anchor we write

- Status: accepted
- Context: a stock SEP-31 anchor (including `testanchor.stellar.org`) waits to see a direct Stellar payment before it reports `completed`. Funds in the escrow contract never reach it, so the milestone M2 flow (lock, anchor completes, release) cannot pass against a stock anchor.
- Options: (A) write a small test anchor that counts a `Locked` escrow transfer as the sender's funding; (B) release to the anchor once it accepts the transfer, which removes the refund after that point; (C) drop the escrow and only track transfers.
- Decision: A. The test anchor lives in `tools/test-anchor` and implements SEP-1, SEP-10 and the SEP-31 transaction routes the relay uses.
- Reason: B weakens the refund guarantee, which is the point of the project, and C removes the escrow altogether. A keeps the guarantee and documents what an anchor must do to support it.
- Consequences: RemitGrid works only with anchors that read the escrow, and the README says so. The anchor client is still tested against recorded responses from the stock test anchor for SEP-1, SEP-10 and the parts of SEP-31 that do not involve funding.

## 2026-12-17: narrow the project to the escrow leg

- Status: accepted
- Context: a search of the Wave repo list showed quote comparison, SEP-31 orchestration and remittance apps are already built by several projects.
- Options: a full remittance app; only the refundable escrow plus relay, SDK and tracker.
- Decision: the escrow leg only.
- Reason: none of the existing projects ties an on-chain refund guarantee to the anchor's SEP-31 status, and a small piece is easier for other apps to adopt.
- Consequences: no quote, deposit or KYC screens in v1.
