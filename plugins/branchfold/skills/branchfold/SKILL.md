---
name: branchfold
description: Open Branchfold to visualize, revisit, and organize AI conversation branches. Use when the user invokes $branchfold or asks to open, view, or work with a Branchfold conversation tree.
---

# Branchfold

For a normal launch, call the Branchfold `show_branchfold` tool. For a specific ChatGPT conversation requested by the user, follow the snapshot workflow below.

- With no explicitly approved conversation data, open the sample tree.
- When the user has explicitly approved real Q&A pairs for display, pass only those pairs with a stable conversation key and title.
- Never invent turns or claim that Branchfold automatically reads chat history through this skill.
- A tool result alone does not confirm a visible panel. If the panel is unverified, say the view was requested and explain that the picker lists enabled local sources (Codex by default). ChatGPT project chats are not synced.
- Keep the response brief after the interface opens.
- If the user reports only a text reply, a missing `show_branchfold` tool, or a missing picker, offer the repository's `Open-Branchfold.cmd` on Windows or `Open-Branchfold-macOS.command` on macOS. It opens a standalone local Codex picker. On macOS, if Codex Desktop cannot find `show_branchfold`, suggest trusting the workspace or setting the absolute `node` path from `which node` (for example `/opt/homebrew/bin/node`) in `~/.codex/config.toml` and restarting Codex Desktop. Do not claim the standalone picker imports ChatGPT project history.

## Other platforms

Use a stable platform prefix (gemini:, gemini-cli:, deepseek:, antigravity:) for explicitly supplied Q&A. Only describe a source as connected after checking the picker. Local snapshots do not sync cloud accounts. Antigravity transcript support is experimental and requires --antigravity.

## Selected ChatGPT conversation (experimental)

- Only use a chat explicitly selected for display. When the host provides thread tools, identify the exact ChatGPT thread and use read_thread with outputs disabled. If the selection is ambiguous, ask. Never infer identity from the most recently modified thread.
- Use only user message text and final replies, in chronological order. Omit tool results, internal messages and attachments. Pass stable turn IDs and a conversationKey of `chatgpt:<thread ID>` to show_branchfold. Identify incomplete or truncated data. Never invent missing replies.
- When the widget is not visible and local execution is supported, offer a private local snapshot. With permission to save the selected text, write the filtered desktop history JSON outside tracked files. Run `node server.mjs --local --chatgpt <snapshot-file>` from the plugin directory. Open its private URL in the current desktop side panel if supported. Do not paste the URL into messages or share it.
- Verify the displayed title and count where possible. A snapshot refresh requires a new authorized read. If the host lacks these tools, state the limitation.
