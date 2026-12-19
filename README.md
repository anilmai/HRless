# HRless

A local dashboard for the AI agents running on your machine.

HRless shows every Claude Code, Codex, agy and Antigravity agent in one place: what each one is doing, which subagents it started, and how many tokens it has used. It runs entirely on your machine, only reads local files, and never calls a model.

## Features

- **Live overview** of every agent and session, with status, current step, project and model.
- **Agent tree**: each session with the subagents and the agy or Codex runs it started.
- **Token usage and cost** per tool, over 24 hours, 7, 30 or 90 days, or all time.
- **Plan limits**: 5-hour and weekly usage for Claude, Codex and agy, with reset times.
- **Custom agents**: any other tool can report itself through a small local API.
- **Private by design**: listens on `127.0.0.1` only and sends nothing over the network.

## Install

Requires Node.js 22.5 or newer on `PATH`.

In a Claude Code session:

```
/plugin install hrless --marketplace anilmai/HRless
```

From a shell:

```bash
claude plugin install hrless --marketplace anilmai/HRless
```

In the desktop app: **+ > Plugins > Add marketplace**, enter `anilmai/HRless`, then **Add plugin**.

## Usage

The dashboard starts with your first Claude Code session and stays available at **http://127.0.0.1:4777**. The **HRless** button above the prompt box opens it.

| View | Shows |
| --- | --- |
| List | One card per agent. Click a card for its last prompt and recent steps. |
| Graph | Agents as a tree, orchestrator on top. Drag to pan, scroll to zoom. |
| Story | A short summary of the current work. |
| Tokens | Token use and cost per tool for the selected period. |
| Plan limits | Usage against each tool's 5-hour and weekly limits. |

Use **Now / History** to switch between active agents and all agents in the period, and **This session / All sessions** to narrow the page to one session.

An agent is **working** if its log changed in the last 90 seconds, **idle** within 30 minutes, and **done** after that. The page refreshes every 3 seconds.

## Custom agents

Claude Code, Codex and agy are tracked automatically. Other agents can report themselves with `POST /api/report` (local requests only), or HRless can read their JSON or JSON Lines logs. See [HRLESS.md](HRLESS.md) for the format. The person icon in the toolbar gives a one-line instruction to add to an agent's `AGENTS.md`, `CLAUDE.md` or system prompt.

## Configuration

Settings live in `~/.hrless/config.json` (or the path in `HRLESS_CONFIG`).

Cost is shown at each model's API list price ([server/prices.js](server/prices.js)), as an API-price equivalent rather than a subscription charge. To add a price (USD per 1M tokens; the key matches any model id containing it):

```json
{ "prices": { "gemini-3.8-flash": { "in": 0.3, "out": 2.5 } } }
```

| Variable | Purpose |
| --- | --- |
| `HRLESS_PORT` | Port for the dashboard (default `4777`). |
| `HRLESS_CONFIG` | Path to the config file. |
| `CLAUDE_CONFIG_DIR`, `CODEX_HOME` | Respected when locating session files. |

To run the server by hand:

```bash
node server/server.js --open
```

## Data sources

| Tool | Location |
| --- | --- |
| Claude Code | `~/.claude/projects/*/*.jsonl` |
| Codex | `~/.codex/sessions/**/rollout-*.jsonl` |
| agy (CLI and app) | `~/.gemini/antigravity-cli/conversations/*.db`, `~/.gemini/antigravity/conversations/*.db` |

Token counts include input, output and cache reads and writes, as each tool records them. agy and Codex runs are attached to the Claude agent whose shell call started them; when several start at once, one may occasionally attach to the wrong agent.

## License

[MIT](LICENSE)
