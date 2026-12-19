# Branchfold local sources

On Windows, double-click **Open-Branchfold-Multi.cmd** (or on macOS run **Open-Branchfold-Multi-macOS.command**) to list local Codex and Antigravity sessions. Keep the console open. The original launcher and default Codex MCP server continue to use Codex alone. Only enable sources you want the host to access.

## Choose sources

From the checkout root, use Node.js 20 or later. Replace each example path with your private file. You can combine the flags in any order. An explicit source selection disables the default, so add `--codex` to keep Codex visible.

```powershell
node plugins/branchfold/server.mjs --local --open --codex --antigravity
node plugins/branchfold/server.mjs --local --open --import deepseek "C:\private\deepseek.json" --import gemini "C:\private\gemini.json"
node plugins/branchfold/server.mjs --local --open --import gemini-cli "C:\private\session.json"
node plugins/branchfold/server.mjs --local --open --chatgpt "C:\private\thread.json"
```

The server prints a private loopback URL. Keep it private. Windows and macOS open the URL automatically when you pass `--open`. Other systems can open the URL manually. Click Refresh to discover new sessions. The selected file is checked every three seconds.

| Source | What works | Boundary |
| --- | --- | --- |
| Codex | Existing session index, history, saved layouts | Local sessions |
| Antigravity | Native side-pane MCP App (`aux_pane`) + experimental discovery of App, CLI and IDE transcript files | Requires compatible text logs and `node` on `PATH` |
| ChatGPT | Selected desktop thread pages via --chatgpt | See the README for the desktop page format |
| Gemini CLI | JSON with sessionId and messages of type user or gemini | Text strings and arrays of text parts |
| Gemini and DeepSeek | Selected Q&A or role-based JSON files | No account login, cloud sync, raw Takeout or ZIP parsing |

## Portable JSON

Save one conversation per UTF-8 JSON file outside the repository. Use a stable key unique within the platform. Use chronological text turns with unique IDs for reliable layout recovery.

```json
{
  "conversationKey": "design-01",
  "title": "Design review",
  "turns": [
    {"id": "t1", "question": "What changed?", "answer": "We added source adapters."}
  ]
}
```

You can replace `turns` with a `messages` array. Supported roles include user, assistant and model. Text goes in content. System and tool messages are ignored. For example, a DeepSeek API client can save its own history in this format.

```json
{
  "conversationKey": "review-02",
  "messages": [
    {"id": "u1", "role": "user", "content": "What changed?"},
    {"role": "assistant", "content": "The picker now shows the platform."}
  ]
}
```

For imports, supply an unprefixed key. Branchfold adds the platform prefix. For direct MCP calls to `show_branchfold`, use the prefixed key, such as `deepseek:review-02`, and pass `turns`. Omitted IDs depend on position and question text. Editing earlier questions can change those IDs. File sources accept up to 32 MiB and 250 text turns, with 40,000 characters per question and 100,000 per answer. Replacing a file with another conversation requires restarting the server.

## Antigravity

The [official hooks reference](https://antigravity.google/docs/hooks/) describes the transcript location. Discovery checks the three app directories under `~/.gemini` for `brain/<id>/.system_generated/logs/transcript.jsonl`. The picker shows a short ID and update time. Only selecting a log loads its content. The experimental parser expects USER_INPUT and PLANNER_RESPONSE rows with string content. Other versions may omit or format messages differently. Binary history files are unsupported.

For a local stdio MCP host, set the command to `node` and arguments to the absolute path of `plugins/branchfold/server.mjs` followed by `--antigravity`. Leave off `--local` and `--open`. A host must support MCP Apps to display the embedded canvas. The standalone launcher works independently.

## Add a source

Implement `list()` returning session metadata and `read(id, since)` returning a canvas payload or an unchanged revision. Register it in `sources.mjs`. File adapters can instead normalize input in `adapters.mjs` and reuse `fileSource`. The registry routes only listed IDs. Source paths come from startup configuration, never from widget requests. Each platform has its own conversation key space. Codex keeps its existing IDs.
