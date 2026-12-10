# Branchfold

**Keep the thread. Shape the branches.**

Turn long AI coding conversations into a persistent, editable knowledge tree.

Branchfold is a local-first Codex Desktop plugin that reads a conversation selected by the user, displays each Q&A as a node, and preserves the visual structure you create while the conversation continues.

> Current status: `0.7.2` beta for Windows and Codex Desktop. This repository contains the open-source development version; clean-install verification and additional launch assets remain in progress.

![Branchfold conversation tree overview](docs/images/branchfold-overview.png)

Each spot represents one Q&A. Follow the thread, branch from an earlier decision, and return to the context that matters.

## Why Branchfold

AI conversations rarely follow a straight line. We may begin with one task, follow an answer into an unfamiliar concept, explore that side path, and then return to an earlier point to continue the original work. Along the way, we repeatedly read, question, compare, decide, backtrack, and branch again.

Modern AI can produce useful answers faster than we can fully absorb them. Long transcripts accumulate valuable explanations, decisions, abandoned approaches, and unresolved questions, but their structure disappears into a linear history. The information is not necessarily lost; it is simply difficult to revisit, connect, and use well. As the conversation grows, staying oriented becomes harder precisely when there is more worth remembering.

Branchfold was built to preserve that structure. It places each Q&A on a persistent visual canvas so you can see how a conversation developed, where it branched, which paths were set aside, and where to return next. The interaction stays deliberately simple: Branchfold does not decide what your thinking means or reorganize it for you. It gives you a clear, editable map for staying oriented and finding important answers when you need them again.

The current release supports Codex Desktop. Future work will explore adapters for Claude Code, Gemini CLI, and other AI agent platforms where local history, exports, MCP tools, or compatible data interfaces make responsible integration possible.

## Current capabilities

- Select and refresh recent local Codex conversations.
- Merge split local session files and follow renamed chat titles.
- Add new Q&A without rearranging existing nodes or resetting the viewport.
- Continue from the previous answered turn by default.
- Choose an earlier node as the origin of the next branch.
- Preserve an unanswered turn as a white recovery placeholder after an interrupted response.
- Mark new Q&A with persistent unread indicators.
- Drag nodes, create or remove connections, and undo edits.
- Star, recolor, deprecate, restore, and inspect nodes.
- Select, highlight, move, deprecate, and restore a complete subtree.
- Save layouts atomically with schema migration and local backup recovery.

## Requirements

- Codex Desktop with local plugin support.
- Node.js 20 or later available as `node` on `PATH`.
- A local Codex conversation history.

## Install from this repository

1. Clone or download the repository to a permanent local directory.
2. Keep the repository structure intact, including `.agents`, `.codex`, and `plugins`.
3. Open the repository folder as a project in Codex Desktop.
4. Restart Codex Desktop after installing or changing the plugin.
5. Invoke `$branchfold` or ask Codex to open Branchfold, then select the desired local conversation from the Branchfold header.

Branchfold launches its MCP server with `node` from your `PATH`; the plugin resolves `server.mjs` from its own installation directory. No machine-specific path should be required.

The exact plugin installation flow may change while Codex Desktop plugin distribution evolves. The first public release will include a clean-install walkthrough with screenshots.

## Use Branchfold across all projects

The repository configuration makes Branchfold available while this project is open. For personal development across every Codex project, register the local checkout once in your global `~/.codex/config.toml`:

```toml
[mcp_servers.branchfold]
command = "node"
args = ["ABSOLUTE_PATH_TO_BRANCHFOLD/plugins/branchfold/server.mjs"]
startup_timeout_sec = 10
tool_timeout_sec = 120
```

Keep the public repository portable; do not commit your personal absolute path. After changing the server, skill, or widget, restart Codex Desktop and use a new chat so the updated tools are loaded.

## Basic interaction

- Drag the canvas to pan and use the wheel to zoom.
- Drag a node to reposition it.
- Select a node to view or modify it.
- Use **Select subtree** to move or deprecate a complete branch as one operation.
- Set a branch origin before sending the next Q&A when returning to an earlier idea.
- Hover a connection and click the disconnect cursor to remove it.
- Use **Undo** to reverse the latest layout edit.

## Local data and recovery

Branchfold reads local Codex session history and writes layout state under `.atlas-layouts`. Each successful overwrite preserves the preceding valid state as a `.bak` file. Unversioned layouts are migrated to the current schema when loaded. If the active layout is damaged, Branchfold attempts to recover from its backup.

Conversation content and layouts are not uploaded to a Branchfold service by this version. See [PRIVACY.md](PRIVACY.md) for details.

## Development

```powershell
node --check plugins/branchfold/server.mjs
node --check plugins/branchfold/history.mjs
node --check plugins/branchfold/layout-store.mjs
node --test
```

When npm is available, run `npm run verify`.

## Project status and roadmap

The current priority is reliability and release engineering rather than adding more permanent controls. Planned work includes more parser fixtures, migration coverage, clean-install verification, export/import, search, and host-independent MCP adapters.

See [BRANCHFOLD_PRODUCT_REPORT_ZH.md](BRANCHFOLD_PRODUCT_REPORT_ZH.md) for the current product assessment and [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) for release readiness.

Maintainers can follow [PUBLISHING.md](PUBLISHING.md) for the first GitHub push and subsequent release checks.

## Contributing and security

- [Contributing guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Privacy statement](PRIVACY.md)

## License

Branchfold is available under the [MIT License](LICENSE). Copyright (c) 2026 Chengxi Li.
