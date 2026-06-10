import { withRetry } from '../core/retry.js';

function getApiKey(config) {
  const envName = config.apiKeyEnv || 'OPENAI_API_KEY';
  const key = process.env[envName];
  if (!key) {
    throw new Error(`Missing API key. Set ${envName} in your environment.`);
  }
  return key;
}

function extractText(responseJson) {
  if (typeof responseJson.output_text === 'string' && responseJson.output_text.length) {
    return responseJson.output_text;
  }

  const output = Array.isArray(responseJson.output) ? responseJson.output : [];
  const chunks = [];
  for (const item of output) {
    const content = Array.isArray(item?.content) ? item.content : [];
    for (const part of content) {
      if (typeof part?.text === 'string') chunks.push(part.text);
    }
  }
  return chunks.join('\n').trim();
}

export function createOpenAIProvider(config) {
  const baseURL = config.baseURL || 'https://api.openai.com/v1';
  const model = config.model || 'gpt-4.1-mini';
  const temperature = Number.isFinite(config.temperature) ? config.temperature : 0.2;
  const maxOutputTokens = Number.isFinite(config.maxOutputTokens) ? config.maxOutputTokens : 500;

  return {
    async generateText({ systemPrompt, userPrompt }) {
      const apiKey = getApiKey(config);

      const responseJson = await withRetry(async () => {
        const response = await fetch(`${baseURL}/responses`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature,
            max_output_tokens: maxOutputTokens,
            input: [
              {
                role: 'system',
                content: [{ type: 'input_text', text: systemPrompt }],
              },
              {
                role: 'user',
                content: [{ type: 'input_text', text: userPrompt }],
              },
            ],
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`OpenAI API ${response.status}: ${errorText}`);
        }

        return response.json();
      });

      const text = extractText(responseJson);
      if (!text) throw new Error('OpenAI provider returned empty text output.');
      return text;
    },
  };
}
