# Publishing Branchfold

This checklist covers the first GitHub push and later source releases. Run commands from the repository root.

## 1. Verify the release candidate

With npm available:

```powershell
npm run verify
```

Equivalent direct Node.js checks:

```powershell
node --check plugins/branchfold/server.mjs
node --check plugins/branchfold/history.mjs
node --check plugins/branchfold/layout-store.mjs
node scripts/check-versions.mjs
node --test
```

Review `git status` and confirm that no conversations, layouts, logs, credentials, environment files, or machine-specific paths are included. The `.gitignore` excludes the normal local-data locations, but it does not replace manual review.

## 2. Authenticate GitHub CLI

```powershell
gh auth login --hostname github.com --git-protocol https --web
gh auth status
```

## 3. Create the first commit

```powershell
git add .
git status
git diff --cached --check
git commit -m "Initial public beta of Branchfold"
```

Inspect the staged file list before committing. If a private or generated file appears, unstage it and update `.gitignore` before continuing.

## 4. Create and push the GitHub repository

For a public repository named `branchfold`:

```powershell
gh repo create branchfold --public --source . --remote origin --push
```

Use `--private` instead of `--public` when a final GitHub-side review is desired before publication.

## 5. Finish the GitHub presentation

- Set the repository description and topics.
- Upload a privacy-safe social preview, screenshots, and demo GIF.
- Confirm that GitHub Actions passes on `main`.
- Create the `v0.7.1` release only after the clean-install and product checks in `RELEASE_CHECKLIST.md` are complete.
