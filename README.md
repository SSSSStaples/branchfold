# Branchfold

**Keep the thread. Shape the branches.**

Turn long AI coding conversations into a persistent, editable knowledge tree.

Branchfold is a local-first conversation viewer and Codex Desktop plugin that reads a conversation selected by the user, displays each Q&A as a node, and preserves the visual structure you create while the conversation continues.

> Current status: `0.9.0` beta for Windows and Codex Desktop. This repository contains the open-source development version. Clean-install verification and additional launch assets remain in progress.

![Branchfold conversation tree overview](docs/images/branchfold-overview.png)

Each spot represents one Q&A. Follow the thread, branch from an earlier decision, and return to the context that matters.

## Why Branchfold

AI conversations rarely follow a straight line. We may begin with one task, follow an answer into an unfamiliar concept, explore that side path, and then return to an earlier point to continue the original work. Along the way, we repeatedly read, question, compare, decide, backtrack, and branch again.

Modern AI can produce useful answers faster than we can fully absorb them. Long transcripts accumulate valuable explanations, decisions, abandoned approaches, and unresolved questions, but their structure disappears into a linear history. The information is not necessarily lost; it is simply difficult to revisit, connect, and use well. As the conversation grows, staying oriented becomes harder precisely when there is more worth remembering.

Branchfold was built to preserve that structure. It places each Q&A on a persistent visual canvas so you can see how a conversation developed, where it branched, which paths were set aside, and where to return next. The interaction stays deliberately simple: Branchfold does not decide what your thinking means or reorganize it for you. It gives you a clear, editable map for staying oriented and finding important answers when you need them again.

Use the same canvas for Codex history, experimental Antigravity logs, selected ChatGPT desktop snapshots and compatible Gemini or DeepSeek JSON files. See [local sources and import formats](docs/platforms.md).

## Current capabilities

- Select local Codex conversations across projects. Refresh reloads the list and the selected conversation. Guardian review sessions are excluded by source.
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

On Windows, double-click `Open-Branchfold.cmd` to open a standalone local picker if the chat only shows a text reply or cannot find `show_branchfold`. On macOS, run or double-click `Open-Branchfold-macOS.command` (or `Open-Branchfold-Multi-macOS.command` for Codex + Antigravity). Both use Node.js on PATH (with automatic Homebrew/nvm/Volta lookup on macOS) or the executable specified by `BRANCHFOLD_NODE`. Keep the terminal open while browsing. The private browser link grants access to local conversations and layout edits, so do not share it. Close the terminal to stop the server. It also stops after 30 minutes without requests.

The default picker shows local Codex sessions. Use `Open-Branchfold-Multi.cmd` (Windows) or `Open-Branchfold-Multi-macOS.command` (macOS) for Codex and experimental Antigravity discovery. Attaching a code directory to a ChatGPT project does not import ChatGPT conversations into that list.

The repository configuration makes Branchfold available while this project is open (including Antigravity side-pane discovery via `.agents/plugins.json`, `plugins/branchfold/plugin.json`, and `plugins/branchfold/mcp_config.json`). For personal development across every Codex project — or on macOS when Codex Desktop reports `show_branchfold` is not found because GUI apps do not inherit `~/.zshrc` `PATH` — register the local checkout once in your global `~/.codex/config.toml` using the full `node` path printed by `which node` (for example `/opt/homebrew/bin/node`):

```toml
[mcp_servers.branchfold]
command = "node"
args = ["ABSOLUTE_PATH_TO_BRANCHFOLD/plugins/branchfold/server.mjs"]
startup_timeout_sec = 10
tool_timeout_sec = 120
```

Keep the public repository portable; do not commit your personal absolute path. After changing the server, skill, or widget, restart Codex Desktop and use a new chat so the updated tools are loaded.

## ChatGPT desktop experiment

When a desktop host supports reading a user-selected ChatGPT thread, it can supply up to 250 text turns to `show_branchfold` with stable turn IDs and a `chatgpt:` conversation key. Branchfold does not independently access a ChatGPT account. Tool availability and embedded rendering depend on the host.

For an isolated preview of a selected snapshot, run the following from the repository root.

```powershell
node plugins/branchfold/server.mjs --local --chatgpt "C:\private\snapshot.json"
```

Input is a desktop `read_thread` result or a newest-first array of pages from one conversation. Keep only the thread ID, kind, title, pagination fields, turn IDs, user text and final answer text. This is a private plaintext file. Store it outside version control and keep the generated local link private. This mode lists only the supplied snapshot. Updating that file refreshes the view. New cloud messages are not fetched automatically.

## Basic interaction

- Deprecated nodes keep their links. Dashed lines mark the boundary between active and gray nodes. Select a gray subtree to drag it together. Ctrl-click two gray nodes to reconnect an older detached chain.

- Drag the canvas to pan and use the wheel to zoom.
- Nearby chains of three or more nodes group automatically according to screen spacing. Click **×N** to browse just that group. The blue count shows unread questions. Opening a question marks only that item as read. Press Escape to collapse the group. Use **Auto / Off** to save a grouping preference for this conversation.
- Drag a node to reposition it.
- Select a node to view or modify it.
- Use **Select subtree** to move or deprecate a complete branch as one operation.
- Set a branch origin before sending the next Q&A when returning to an earlier idea.
- Hover a connection and click the disconnect cursor to remove it.
- Use **Undo** to reverse the latest layout edit.

## Local data and recovery

Branchfold reads enabled local sources and writes layout state under `.atlas-layouts`. Each successful overwrite preserves the preceding valid state as a `.bak` file. Unversioned layouts are migrated to the current schema when loaded. If the active layout is damaged, Branchfold attempts to recover from its backup.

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
