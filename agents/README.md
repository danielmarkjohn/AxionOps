# AxionOps Agent Runtime

This folder contains the provider-portable, config-driven automation runtime that powers AxionOps.

## Architecture

- `agents/config/`
  - `providers.json`: LLM provider registry and defaults
  - `agents.json`: enabled agents, schedule intervals, workflow bindings
  - `workflows/*.json`: workflow-specific runtime settings
- `agents/src/core/`: runtime internals (config load, scheduler, state, logger, workflow runner)
- `agents/src/providers/`: pluggable LLM providers (OpenAI implemented first)
- `agents/src/workflows/`: business workflows (`stock-monitor`, `job-application` scaffold)
- `agents/runtime/state/`: per-agent persisted state between runs

## Commands

- `npm run agent:health`
- `npm run agent:run`
- `npm run agent:run:all`
- `npm run agent:schedule`
- `npm run agent:run:job`

## OpenAI Setup

1. Copy `agents/.env.example` values into your shell environment.
2. Export key:
   - `export OPENAI_API_KEY=...`
3. Run `npm run agent:run`.

## Add New Providers

1. Create a provider module in `agents/src/providers/`.
2. Register it in `agents/src/providers/registry.js`.
3. Add provider config in `agents/config/providers.json`.
4. Point any agent to the new provider in `agents/config/agents.json`.

## Notes for Future Job Application Automation

The `job-application` workflow is scaffolded and disabled by default. It uses the same runtime contract as stock monitoring, so you can add browser tools, resume parsing, and form-filling actions without changing core runtime code.
