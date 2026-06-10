import { withRetry } from '../../core/retry.js';

function decodeHtmlText(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x20B9;|&#8377;/gi, '₹');
}

function normalizeMinus(value) {
  return value.replace(/−/g, '-').trim();
}

function getStockBlock(html) {
  const match = html.match(/<div class="flex flex-align-center">([\s\S]*?)<\/div>/i);
  return match?.[1] ?? null;
}

export async function fetchScreenerSnapshot(sourceUrl) {
  const html = await withRetry(async () => {
    const response = await fetch(sourceUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    });

    if (!response.ok) {
      throw new Error(`Screener responded with status ${response.status}`);
    }

    return response.text();
  });

  const decodedHtml = decodeHtmlText(html);
  const stockBlock = getStockBlock(decodedHtml);
  if (!stockBlock) {
    throw new Error('Could not locate stock block on Screener page.');
  }

  const priceMatch = stockBlock.match(/<span>\s*₹\s*([\d,]+(?:\.\d+)?)\s*<\/span>/i);
  const percentMatch = stockBlock.match(/([+\-−]?\d+(?:\.\d+)?)%/i);

  if (!priceMatch) {
    throw new Error('Could not parse stock price from Screener page.');
  }

  const priceText = priceMatch[1];
  const percentText = percentMatch ? `${normalizeMinus(percentMatch[1])}%` : 'N/A';

  return {
    priceText,
    percentText,
  };
}
