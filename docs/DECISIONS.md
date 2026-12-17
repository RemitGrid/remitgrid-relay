# Decisions

Architecture and product decisions for this repo, newest first. Add an entry whenever a choice is made that the PRD, SPEC or standards do not already settle. Never edit an old entry; if a decision changes, add a new entry that supersedes it.

## 2026-12-17: narrow the project to the escrow leg

- Status: accepted
- Context: a search of the Wave repo list showed quote comparison, SEP-31 orchestration and remittance apps are already built by several projects.
- Options: a full remittance app; only the refundable escrow plus relay, SDK and tracker.
- Decision: the escrow leg only.
- Reason: none of the existing projects ties an on-chain refund guarantee to the anchor's SEP-31 status, and a small piece is easier for other apps to adopt.
- Consequences: no quote, deposit or KYC screens in v1.
