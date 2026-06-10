# AxionOps

AxionOps is a local agent automation console. It combines a React dashboard, a config-driven agent runtime, provider-portable LLM adapters, and workflow modules that can automate repeatable tasks.

The first production workflow monitors Bharti Airtel stock data from Screener and writes structured run history. The same runtime is set up to grow into job application automation and other browser/API-driven agents.

## What It Does

- Runs automation agents from config files
- Tracks stock price snapshots and agent run history
- Supports portable LLM providers through `agents/config/providers.json`
- Starts with OpenAI as the first provider
- Exposes a local dashboard for agent status, recent logs, and manual runs
- Keeps workflow-specific behavior isolated under `agents/src/workflows/`

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- Playwright
- Node.js ESM runtime
- OpenAI Responses API adapter

## Project Structure

- `src/`: React dashboard UI
- `vite.config.ts`: Vite app config plus local agent API routes
- `agents/config/`: provider, agent, and workflow configuration
- `agents/src/core/`: config loading, scheduling, state, logging, retry, workflow runner
- `agents/src/providers/`: LLM provider adapters
- `agents/src/workflows/`: automation workflows
- `logs/`: local runtime logs, ignored by git
- `tests/`: Playwright automation specs

## Getting Started

Install dependencies:

```bash
npm install
```

Start the UI:

```bash
npm run dev
```

Open:

```text
http://localhost:8104
```

Run the agent health check:

```bash
npm run agent:health
```

Run the stock monitor once:

```bash
npm run agent:run
```

Start scheduled automation:

```bash
npm run agent:schedule
```

## OpenAI Setup

OpenAI is configured as the first LLM provider.

```bash
export OPENAI_API_KEY=your_key_here
npm run agent:run
```

Provider settings live in:

```text
agents/config/providers.json
```

To add another provider later, create a provider module in `agents/src/providers/`, register it in `agents/src/providers/registry.js`, and point an agent to it in `agents/config/agents.json`.

## Current Workflows

### Stock Monitor

Config:

```text
agents/config/workflows/stock-monitor.json
```

Behavior:

- Fetches Bharti Airtel data from Screener
- Parses price and daily percentage movement
- Writes entries to `logs/stock-prices.log`
- Persists last run state in `agents/runtime/state/`
- Optionally asks the configured LLM for a concise operational summary

### Job Application Automation

Config:

```text
agents/config/workflows/job-application.json
```

This is scaffolded and disabled by default. It is ready for future browser automation, resume tailoring, application tracking, and LLM-assisted decision steps.

## Useful Scripts

- `npm run dev`: start dashboard
- `npm run build`: build production UI
- `npm run preview`: preview production build
- `npm run agent:health`: validate agent config wiring
- `npm run agent:run`: run stock monitor
- `npm run agent:run:all`: run all enabled agents once
- `npm run agent:schedule`: run enabled agents on intervals
- `npm run agent:run:job`: run job application workflow if enabled
- `npm run test:e2e`: run Playwright tests

## Notes

Runtime logs and local state are intentionally ignored by git. They are operational data, not source code.
