import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { buildStockSummaryPrompt } from './prompts.js';
import { fetchScreenerSnapshot } from './screener.js';

function toNumber(value) {
  const normalized = value.replace(/,/g, '').trim();
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function pickTrend(currentPrice, previousPrice) {
  if (previousPrice == null) return 'flat';
  if (currentPrice > previousPrice) return 'up';
  if (currentPrice < previousPrice) return 'down';
  return 'flat';
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

async function appendStockLog(logPath, line) {
  await mkdir(path.dirname(logPath), { recursive: true });
  await appendFile(logPath, `${line}\n`, 'utf8');
}

export async function run({ agent, workflowConfig, previousState, providerFactory, logger }) {
  const snapshot = await fetchScreenerSnapshot(workflowConfig.sourceUrl);

  const priceNumber = toNumber(snapshot.priceText);
  const previousPrice = previousState?.data?.lastPrice ?? null;
  const deltaNumber =
    priceNumber != null && previousPrice != null
      ? Number.parseFloat((priceNumber - previousPrice).toFixed(2))
      : null;

  const percentNumber = toNumber(snapshot.percentText.replace('%', '').replace('+', ''));
  const threshold = workflowConfig.alert?.percentThreshold ?? 2;
  const thresholdTriggered =
    percentNumber != null ? Math.abs(percentNumber) >= Number(threshold) : false;

  const trend = pickTrend(priceNumber, previousPrice);
  const deltaText = deltaNumber == null ? 'N/A' : `${deltaNumber >= 0 ? '+' : ''}${deltaNumber.toFixed(2)}`;
  const priceLabel = `${snapshot.priceText} INR`;

  const logLine = `${new Date().toISOString()} | ${workflowConfig.queryLabel} | ${priceLabel} | ${snapshot.percentText} | ${deltaText} | today | source=${workflowConfig.source}`;
  const logPath = path.resolve(process.cwd(), workflowConfig.logFile);
  await appendStockLog(logPath, logLine);

  let llmAnalysis = null;
  if (agent.llm?.enabled) {
    try {
      const provider = providerFactory.create(agent.llm.provider);
      const prompt = buildStockSummaryPrompt({
        company: workflowConfig.company,
        symbol: workflowConfig.symbol,
        price: priceLabel,
        percent: snapshot.percentText,
        delta: deltaText,
        trend,
        thresholdTriggered,
      });
      const text = await provider.generateText(prompt);
      llmAnalysis = safeJsonParse(text) || { summary: text, action: 'review', severity: 'low' };
    } catch (error) {
      await logger.warn('LLM analysis skipped due to provider error', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  await logger.info('Stock snapshot captured', {
    symbol: workflowConfig.symbol,
    price: priceLabel,
    percent: snapshot.percentText,
    delta: deltaText,
    thresholdTriggered,
    llmAnalysis,
  });

  return {
    status: 'ok',
    summary: llmAnalysis?.summary ?? `Captured ${workflowConfig.symbol} at ${priceLabel}`,
    statePatch: {
      lastPrice: priceNumber,
      lastPercent: snapshot.percentText,
      lastDelta: deltaText,
      lastTrend: trend,
      lastThresholdTriggered: thresholdTriggered,
      lastLLMAnalysis: llmAnalysis,
    },
  };
}
