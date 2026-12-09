# Release checklist

## Code and data

- [ ] `npm run verify` passes on a clean checkout.
- [x] Existing unversioned layouts migrate successfully.
- [x] A damaged primary layout recovers from its backup.
- [x] No local conversations, layouts, logs, credentials, or absolute user paths are included in the release candidate.
- [x] Version numbers are consistent across the package, MCP server, UI, and release notes.

## Product verification

- [ ] Select and refresh a local conversation.
- [ ] Append a new answered Q&A without moving existing nodes.
- [ ] Recover an unanswered white node after an interrupted response.
- [ ] Select, move, deprecate, restore, and undo a subtree.
- [ ] Restart Codex and confirm layout persistence.
- [ ] Test narrow side panel and full-screen layouts.

## Open-source presentation

- [x] README contains a clear value proposition, installation, usage, privacy, and troubleshooting.
- [ ] Demo GIF and screenshots contain no private conversation data.
- [x] MIT License has been selected and attributed to Chauncey Li.
- [x] CHANGELOG is current; final GitHub Release notes remain to be published.
- [ ] Repository description, topics, social preview, and issue templates are configured.
