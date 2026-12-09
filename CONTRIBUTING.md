# Contributing

Thank you for helping improve Branchfold.

## Development checks

Requirements: Node.js 20 or later.

```powershell
npm install
npm run verify
```

## Pull requests

- Keep changes focused and explain the user problem they solve.
- Preserve existing user layouts and add a migration when saved data changes.
- Add or update tests for parsing, persistence, and graph-state behavior.
- Do not commit local conversation data, `.atlas-layouts` files, logs, credentials, or machine-specific paths.
- Keep visible controls minimal. Prefer improving an existing interaction over adding another permanent button.

## Bug reports

Include the Branchfold version, Codex version, operating system, expected behavior, actual behavior, and minimal reproduction steps. Redact conversation text and local paths before sharing logs or layout data.
