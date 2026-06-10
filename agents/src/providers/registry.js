import { createOpenAIProvider } from './openai-provider.js';

export function createProviderFactory(providersConfig) {
  const providers = providersConfig.providers || {};
  const defaultProvider = providersConfig.defaultProvider || 'openai';

  return {
    create(name) {
      const providerName = name || defaultProvider;
      const config = providers[providerName];

      if (!config || config.enabled === false) {
        throw new Error(`Provider ${providerName} is not configured or is disabled.`);
      }

      if (providerName === 'openai') {
        return createOpenAIProvider(config);
      }

      throw new Error(`Unknown provider: ${providerName}`);
    },
    defaultProvider,
  };
}
