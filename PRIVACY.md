# Privacy

Branchfold is local-first. The current Codex adapter reads conversation history from the local Codex session directory and stores Branchfold layout state in this project’s `.atlas-layouts` directory.

## Data Branchfold reads

- Local Codex session metadata and Q&A content needed to build the selected conversation tree.
- The local Codex session index, when available, to display renamed conversation titles.

- Optional sources include selected plaintext JSON files and local Antigravity transcripts. Imported files are parsed to populate the picker. Antigravity discovery lists file metadata before reading a selected transcript. Keep private files outside the repository.

## Data Branchfold writes

- Node positions, custom connections, colors, starred/deprecated state, unread state, and related layout metadata.
- A backup of the preceding layout state beside the active layout file.

## Network behavior

The current Branchfold widget does not upload conversation content or layout data to a Branchfold service. The host application and model provider may have their own data handling policies, which are outside this repository.

## Before reporting a bug

Layout files and logs may reveal conversation structure or local paths. Remove private data before attaching them to a public issue.
