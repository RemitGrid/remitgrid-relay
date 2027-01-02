# Changelog

All notable changes to this repo are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Node.js and TypeScript project with strict settings, lint, type check, tests and build.
- `transferId`: the escrow's id for an anchor transaction.
- SEP-1 client: reads and checks the anchor's `stellar.toml`, tested against a recording from `testanchor.stellar.org`.
- SEP-10 client: signs in to the anchor after checking its challenge, tested against an exchange recorded from `testanchor.stellar.org`.
- SEP-31 status client: reads one transaction's status, tested against the SEP-31 examples and a recorded not-found answer.
- CI, dependency audit, dependency review, malware scan and Dependabot.
- Issue and pull request templates, `AGENTS.md` and `HANDOFF.md`.
- `docs/API.md`: `POST /watch`, `GET /transfers/:id`, `GET /health` and the transfer state machine.
- Project docs: contributing guide, security policy, code of conduct, PRD, architecture and decisions.
