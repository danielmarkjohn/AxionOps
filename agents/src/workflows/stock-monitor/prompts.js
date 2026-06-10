export function buildStockSummaryPrompt({ company, symbol, price, percent, delta, trend, thresholdTriggered }) {
  return {
    systemPrompt:
      'You are a trading operations assistant. Keep output concise and operational. Return valid JSON only.',
    userPrompt: `Analyze this stock snapshot and return JSON with keys: summary, action, severity.

Company: ${company}
Symbol: ${symbol}
Price: ${price}
PercentChange: ${percent}
DeltaVsLastRun: ${delta}
Trend: ${trend}
ThresholdTriggered: ${thresholdTriggered}

Rules:
- severity: one of low|medium|high
- action: short recommendation for an automation system
- summary: 1 sentence`,
  };
}
