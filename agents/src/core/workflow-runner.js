import crypto from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadState, saveState } from './state-store.js';

function createRunId(agentId) {
  const random = crypto.randomBytes(3).toString('hex');
  return `${agentId}-${Date.now()}-${random}`;
}

async function loadWorkflowModule(workflowName) {
  const workflowPath = path.resolve(process.cwd(), 'agents', 'src', 'workflows', workflowName, 'index.js');
  return import(pathToFileURL(workflowPath).href);
}

export async function runAgent({ agent, workflowConfig, providerFactory, logger }) {
  const runId = createRunId(agent.id);
  const runLogger = logger({ agentId: agent.id, workflow: agent.workflow, runId });
  const startedAt = Date.now();

  await runLogger.info('Agent run started', { runId });

  const previousState = await loadState(agent.id);
  const workflowModule = await loadWorkflowModule(agent.workflow);

  if (typeof workflowModule.run !== 'function') {
    throw new Error(`Workflow ${agent.workflow} must export run(context)`);
  }

  let result;
  try {
    result = await workflowModule.run({
      agent,
      workflowConfig,
      previousState,
      providerFactory,
      logger: runLogger,
    });

    const nextState = {
      lastRunAt: new Date().toISOString(),
      data: {
        ...(previousState?.data || {}),
        ...(result?.statePatch || {}),
      },
      lastResult: {
        status: result?.status ?? 'ok',
        summary: result?.summary ?? null,
      },
    };

    await saveState(agent.id, nextState);

    await runLogger.info('Agent run completed', {
      durationMs: Date.now() - startedAt,
      status: result?.status ?? 'ok',
    });

    return { runId, ...result };
  } catch (error) {
    await runLogger.error('Agent run failed', {
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}
