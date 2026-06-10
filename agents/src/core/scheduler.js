export async function runOnce(agents, runAgentById) {
  for (const agent of agents) {
    await runAgentById(agent.id);
  }
}

export function startIntervalScheduler(agents, runAgentById, logger, defaultIntervalSeconds = 1800) {
  const timers = [];

  for (const agent of agents) {
    const intervalSeconds = agent.schedule?.intervalSeconds ?? defaultIntervalSeconds;
    const intervalMs = intervalSeconds * 1000;

    logger.info('Scheduling agent', { agentId: agent.id, intervalSeconds });

    const timer = setInterval(async () => {
      try {
        await runAgentById(agent.id);
      } catch (error) {
        logger.error('Scheduled run failed', {
          agentId: agent.id,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }, intervalMs);

    timers.push(timer);
  }

  return () => {
    for (const timer of timers) clearInterval(timer);
  };
}
