import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';

const rpc = 'https://soroban-testnet.stellar.org/';
const live = process.argv.includes('--live');
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true } });
let browser;
try {
  const address = server.httpServer.address();
  assert.ok(address && typeof address === 'object');
  const channel = existsSync(chromium.executablePath()) ? undefined : 'chrome';
  browser = await chromium.launch({ headless: true, channel });
  const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (request.url() === rpc && request.method() === 'POST') requests.push(request.postDataJSON());
  });

  const response = await page.goto('http://127.0.0.1:' + address.port, { waitUntil: 'load' });
  assert.equal(response?.status(), 200);
  const status = page.getByRole('status');
  const source = page.getByLabel('Source');
  const button = page.getByRole('button', { name: 'Look up label' });
  assert.equal(await status.getAttribute('aria-live'), 'polite');
  assert.equal(await status.getAttribute('aria-atomic'), 'true');
  for (let index = 0; index < 5; index += 1) await page.keyboard.press('Tab');
  assert.equal(await button.evaluate((element) => element.matches(':focus-visible')), true);
  await page.keyboard.press('Enter');
  await page.getByText('Library exercise. One exact key matched.', { exact: true }).waitFor();
  assert.deepEqual(await page.locator('tbody td').allTextContents(), ['No match', 'Found', 'No match']);
  assert.equal(requests.length, 0);
  await page.getByLabel('Workshop label').fill('Tide Room');
  await button.click();
  await page.getByText('Use 1–32 letters, digits or underscores for the label.', { exact: true }).waitFor();
  assert.deepEqual(await page.locator('tbody td').allTextContents(), ['—', '—', '—']);
  await page.getByLabel('Workshop label').fill('Other');
  await button.click();
  await page.getByText('Library exercise. No exact key matched.', { exact: true }).waitFor();
  assert.deepEqual(await page.locator('tbody td').allTextContents(), ['No match', 'No match', 'No match']);
  assert.equal(requests.length, 0);

  await source.selectOption('testnet');
  assert.equal(await page.getByLabel('Workshop label').inputValue(), 'ResList');
  assert.deepEqual(await page.locator('tbody td').allTextContents(), ['—', '—', '—']);
  if (!live) {
    await page.route(rpc, (route) => route.fulfill({
      status: 503,
      headers: { 'access-control-allow-origin': '*' },
      body: '',
    }));
  }

  await button.click();
  if (live) {
    await page.getByText(/^Public Testnet, ledger \d+\./).waitFor();
    console.log(await status.textContent());
    console.log('Live reference rows: ' + (await page.locator('tbody td').allTextContents()).join(', '));
  } else {
    await page.getByText('The Testnet lookup could not be completed. Try again.', { exact: true }).waitFor();
    assert.deepEqual(await page.locator('tbody td').allTextContents(), ['—', '—', '—']);
  }
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'getLedgerEntries');
  assert.equal(requests[0].params.keys.length, 3);
  assert.equal(new Set(requests[0].params.keys).size, 3);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  assert.deepEqual(errors, []);
  console.log('PASS Browser Type Cabinet keyboard and lookup states');
  console.log('Chromium verified the DOM status contract. Screen-reader speech was not tested.');
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => server.httpServer.close((error) =>
    error ? reject(error) : resolve()));
}
