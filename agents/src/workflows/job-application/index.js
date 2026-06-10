export async function run({ workflowConfig, logger }) {
  await logger.info('Job application workflow placeholder executed', {
    targetRole: workflowConfig.targetRole,
    regions: workflowConfig.regions,
    note: workflowConfig.notes,
  });

  return {
    status: 'ok',
    summary: 'Job application workflow scaffold is ready for tool integrations.',
    statePatch: {
      scaffoldReady: true,
      targetRole: workflowConfig.targetRole,
      regions: workflowConfig.regions,
    },
  };
}
