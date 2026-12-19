# Changelog

All notable changes to Branchfold will be documented in this file.

## [Unreleased]

### 0.9.0 beta

- Share one picker and layout workflow across local sources. Preserve existing Codex and ChatGPT layout keys.
- Add opt-in Antigravity transcript discovery, Gemini CLI JSON and portable Gemini and DeepSeek snapshots. See [source formats](docs/platforms.md).

- Prototype an isolated ChatGPT desktop snapshot viewer with chronological links, stable turn IDs and saved layouts. Ordinary Chat support and live account sync remain unverified.

## [0.8.2] - 2026-12-13

- Preserve gray chains and support selecting, moving and reconnecting deprecated nodes without including active neighbors.
- Keep Q&A text selected during refresh. Position the copy menu inside the dialog and flip it near the edges.

## [0.8.1] - 2026-12-13

- Detach deprecated nodes, clear related connection styles and prevent automatic relinking.
- Add a standalone Windows launcher for the local conversation picker when embedded views are unavailable.

## [0.8.0] - 2026-12-13

- Group dense chains by local screen spacing, with unread counts on each badge.
- Browse individual groups without changing the camera or moving nodes.
- Save automatic grouping preferences separately for each conversation.

## [0.7.3] - 2026-12-13

- Filter Guardian sessions by source and list conversations across projects beyond the previous recency limits.
- Retry the widget connection on refresh and resolve selected sessions after a server restart.
- Show the zoom level and grouping rules. Follow graph links when grouping nodes connected out of chronological order.

## [0.7.2] - 2026-12-10

### Added

- Added the `$branchfold` skill as a concise way to open Branchfold.
- Added a privacy-safe product screenshot and clearer local-development guidance.

### Fixed

- Restored a portable project-level MCP registration while keeping personal global configuration outside the repository.
- Excluded local task artifacts and generated outputs from source control.

## [0.7.1] - 2026-12-09

### Brand

- Renamed the public product from Atlas to Branchfold.
- Adopted the tagline: “Keep the thread. Shape the branches.”
- Kept legacy Atlas storage identifiers temporarily so existing local layouts remain available.

### Added

- Versioned layout persistence with migration from unversioned layouts.
- Atomic layout writes, preceding-state backup, and automatic backup recovery.
- Automated persistence tests and GitHub Actions verification.
- Subtree-wide deprecation and restoration as one undoable edit.
- Recovery-aware branching that skips unanswered white placeholders.
- Open-source preparation documents and privacy guidance.
- MIT License attributed to Chengxi Li.

### Changed

- Increased default vertical spacing for newly appended nodes.
- Replaced machine-specific MCP paths with `${PLUGIN_ROOT}` and `node` on `PATH`.

## [0.7.0] - 2026-12-08

### Changed

- Public UI, plugin metadata, MCP tools, documentation, and version identity now use Branchfold.
- Legacy Atlas MCP tool aliases remain accepted during migration.

## [0.6.0] - 2026-12-08

### Added

- Local Codex conversation selection and refresh.
- Incremental synchronization without rearranging existing nodes.
- Automatic chaining, explicit branch origins, and persistent unread indicators.
- Subtree selection, highlighting, group movement, starring, colors, deprecation, connections, undo, and fit.
- White, cream, and sage canvas themes.
