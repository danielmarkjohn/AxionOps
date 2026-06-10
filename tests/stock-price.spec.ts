import { expect, test } from '@playwright/test';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const LOG_DIR = path.resolve(process.cwd(), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'stock-prices.log');

async function appendLog(entry: string) {
  await mkdir(LOG_DIR, { recursive: true });
  await appendFile(LOG_FILE, `${entry}\n`, 'utf8');
}

test('Track Stock Prices', async ({ page, browserName }) => {
  test.skip(
    browserName !== 'chromium',
    'Runs only in Chromium for consistency with current stock automation.'
  );

  await page.goto('https://www.screener.in/company/BHARTIARTL/consolidated/', {
    waitUntil: 'domcontentloaded',
  });
  await expect(page).toHaveURL(/screener\.in\/company\/BHARTIARTL\/consolidated/i);
  await page.waitForLoadState('domcontentloaded');

  const stockRow = page.locator('div.flex.flex-align-center:has(span:has-text("₹"))').first();
  await expect(stockRow).toBeVisible();

  const rawPrice = (await stockRow.locator('span').first().innerText()).trim();
  const rawChange = (await stockRow.locator('span.font-size-12').first().innerText()).trim();

  const priceMatch = rawPrice.match(/₹\s*([\d,]+(?:\.\d+)?)/);
  const percentMatch = rawChange.match(/[+\-]?\d+(?:\.\d+)?%/);
  const price = priceMatch ? `${priceMatch[1]} INR` : 'N/A';
  const percent = percentMatch?.[0] ?? 'N/A';
  const delta = 'N/A';
  const rangeLabel = 'today';

  await appendLog(
    `${new Date().toISOString()} | Airtel Share Price | ${price} | ${percent} | ${delta} | ${rangeLabel} | source=screener`
  );

  expect(price).not.toBe('N/A');
});
