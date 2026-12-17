# Contributing to remitgrid-relay

1. Pick an open issue and ask to be assigned. One contributor per issue at a time; an issue is unassigned after 48 hours without a draft pull request.
2. Read the issue's "Where the change goes" and "Acceptance criteria". Change only the files it lists.
3. Branch from `main`: `feat/…`, `fix/…`, `docs/…` or `chore/…`, with the issue number.
4. Commit with Conventional Commits: `type(scope): description`. One logical change per commit.
5. Run the local checks (they arrive with the project setup in milestone M0):

```bash
npm ci
npm run lint
npm run typecheck
npm test
```

6. Open a pull request with `Closes #<issue>`, what changed and how you tested it.

Maintainers reply to every issue comment and pull request within 24 hours.
