# Changelog

All notable changes to Branchfold will be documented in this file.

## [Unreleased]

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
