import { loadSystemConfig } from './core/config-loader.js';
import { createLogger } from './core/logger.js';
import { runAgent } from './core/workflow-runner.js';
import { runOnce, startIntervalScheduler } from './core/scheduler.js';
import { createProviderFactory } from './providers/registry.js';

function loggerFactory(context = {}) {
  return createLogger(context);
}

function printHelp() {
  console.log(`Agent CLI\n\nCommands:\n  node agents/src/index.js health\n  node agents/src/index.js run <agent-id>\n  node agents/src/index.js run-all\n  node agents/src/index.js schedule\n`);
}

async function main() {
  const command = process.argv[2];
  const arg = process.argv[3];

  if (!command) {
    printHelp();
    process.exit(1);
  }

  const systemConfig = await loadSystemConfig();
  const providerFactory = createProviderFactory(systemConfig.providersConfig);

  const rootLogger = loggerFactory({ service: 'agent-runtime' });
  const enabledAgents = systemConfig.agentsConfig.agents.filter((agent) => agent.enabled);

  async function runAgentById(agentId) {
    const agent = enabledAgents.find((item) => item.id === agentId);
    if (!agent) throw new Error(`Enabled agent not found: ${agentId}`);

    const workflowConfig = systemConfig.workflowConfigs[agent.workflow];
    return runAgent({
      agent,
      workflowConfig,
      providerFactory,
      logger: loggerFactory,
    });
  }

  if (command === 'health') {
    await rootLogger.info('Health check passed', {
      enabledAgents: enabledAgents.map((a) => a.id),
      defaultProvider: providerFactory.defaultProvider,
      timezone: systemConfig.agentsConfig.runtime?.timezone,
    });
    return;
  }

  if (command === 'run') {
    if (!arg) throw new Error('Usage: run <agent-id>');
    await runAgentById(arg);
    return;
  }

  if (command === 'run-all') {
    await runOnce(enabledAgents, runAgentById);
    return;
  }

  if (command === 'schedule') {
    const defaultIntervalSeconds = systemConfig.agentsConfig.runtime?.defaultIntervalSeconds ?? 1800;

    await rootLogger.info('Starting scheduler', {
      enabledAgents: enabledAgents.map((a) => a.id),
      defaultIntervalSeconds,
    });

    await runOnce(enabledAgents, runAgentById);
    startIntervalScheduler(enabledAgents, runAgentById, rootLogger, defaultIntervalSeconds);

    // Keep process alive for long-running scheduler mode.
    await new Promise(() => {});
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error) => {
  console.error('Agent CLI failed:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
