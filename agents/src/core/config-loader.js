import { readFile } from 'node:fs/promises';
import path from 'node:path';

const AGENTS_ROOT = path.resolve(process.cwd(), 'agents');
const CONFIG_ROOT = path.join(AGENTS_ROOT, 'config');

async function readJson(filePath) {
  const content = await readFile(filePath, 'utf8');
  return JSON.parse(content);
}

function assert(condition, message) {
  if (!condition) throw new Error(`Config validation failed: ${message}`);
}

export async function loadSystemConfig() {
  const providersPath = path.join(CONFIG_ROOT, 'providers.json');
  const agentsPath = path.join(CONFIG_ROOT, 'agents.json');

  const providersConfig = await readJson(providersPath);
  const agentsConfig = await readJson(agentsPath);

  assert(providersConfig?.providers, 'providers.json must include providers object');
  assert(Array.isArray(agentsConfig?.agents), 'agents.json must include agents array');

  const workflowConfigs = {};
  for (const agent of agentsConfig.agents) {
    assert(agent.id, 'agent.id is required');
    assert(agent.workflow, `agent ${agent.id} must define workflow`);

    const workflowPath = path.join(CONFIG_ROOT, 'workflows', `${agent.workflow}.json`);
    workflowConfigs[agent.workflow] = await readJson(workflowPath);
  }

  return {
    agentsRoot: AGENTS_ROOT,
    configRoot: CONFIG_ROOT,
    providersConfig,
    agentsConfig,
    workflowConfigs,
  };
}
