# Type Cabinet Implementation Plan

**Goal:** Ship the private original library-kiosk diagnostic with verified offline and read-only Testnet behavior.
**Architecture:** The encoder and two lookup sources share exact key correlation. A small browser panel displays three labeled results. Verification checks both SDK semantics and the production browser workflow.
**Tech Stack:** Node 24.19.0 verified, npm 11.17.0, Stellar JS SDK 17.4.0, TypeScript 5.9.3, Vite 7.3.0, Playwright 1.66.1.
**Source spec:** docs/superpowers/specs/2026-12-23-type-cabinet-design.md

---

### Task 1: Encode and diagnose the three exact keys

**Files:**
- Create: `package.json`
- Create: `package-lock.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `src/lookup.ts`
- Test:   `tests/lookup.test.ts`

**Effort:** medium
**Provides:** `lookup(query: Query, mode: Mode, request?: typeof fetch): Promise<Result>`, `exercise: Query`, `reference: Query`, `InputError extends Error`, `Query`, `Mode`
**Requires:**

- [ ] **Step 1: Write the failing test and package setup**

File `package.json`.

```json
{
  "name": "stellar-type-cabinet",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22.12.0" },
  "scripts": {
    "dev": "vite --host 127.0.0.1 --strictPort",
    "test": "node --experimental-strip-types --test --test-reporter=tap",
    "test:browser": "node scripts/check-browser.mjs",
    "check": "tsc --noEmit && npm test",
    "build": "tsc --noEmit && vite build"
  },
  "dependencies": { "@stellar/stellar-sdk": "17.4.0" },
  "devDependencies": { "@types/node": "24.10.1", "playwright": "1.66.1", "typescript": "5.9.3", "vite": "7.3.0" }
}
```

File `tsconfig.json`.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowImportingTsExtensions": true,
    "strict": true,
    "verbatimModuleSyntax": true,
    "noEmit": true,
    "skipLibCheck": true,
    "lib": ["ES2022", "DOM"],
    "types": ["node"]
  },
  "include": ["src/**/*.ts", "tests/**/*.ts"]
}
```

File `.gitignore`.

```gitignore
node_modules/
dist/
.env
.env.*
```

File `tests/lookup.test.ts`.

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { xdr } from '@stellar/stellar-sdk';
import { classify, encodeKeys, exercise, InputError, lookup, reference, TESTNET_RPC } from '../src/lookup.ts';

test('encodes the same exact visible label under three separate discriminants', () => {
  const keys = encodeKeys(exercise);
  assert.equal(new Set(keys.map((key) => key.xdr)).size, 3);
  const decoded = keys.map(({ xdr: encoded }) => {
    const entry = xdr.LedgerKey.fromXDR(encoded, 'base64');
    assert.ok(entry.type === 'contractData');
    return entry.value.key;
  });
  assert.deepEqual(decoded.map((key) => key.type), ['scvString', 'scvSymbol', 'scvBytes']);
  for (const key of decoded) {
    const bytes = key.type === 'scvString' ? key.str.bytes
      : key.type === 'scvSymbol' ? key.sym.bytes
      : key.type === 'scvBytes' ? key.bytes.value : null;
    assert.ok(bytes instanceof Uint8Array);
    assert.equal(new TextDecoder().decode(bytes), 'TideRoom');
  }
});

test('checks input bounds and contrasts durability and case at the ledger-key level', () => {
  for (const label of ['', 'Tide Room', ' TideRoom', 'TideRoom\n', 'é', 'a'.repeat(33)]) {
    assert.throws(() => encodeKeys({ ...exercise, label }), InputError);
  }
  assert.equal(encodeKeys({ ...exercise, label: 'A_'.repeat(16) }).length, 3);
  assert.throws(() => encodeKeys({ ...exercise, contract: 'C123' }), InputError);
  assert.notEqual(encodeKeys({ ...exercise, durability: 'temporary' })[1].xdr, encodeKeys(exercise)[1].xdr);
  assert.notEqual(encodeKeys({ ...exercise, label: 'tideroom' })[1].xdr, encodeKeys(exercise)[1].xdr);
});

test('classifies positive, absent and several exact matches', () => {
  const keys = encodeKeys(exercise);
  assert.deepEqual(classify(keys, [keys[0].xdr, keys[2].xdr]).map((row) => row.present), [true, false, true]);
  assert.deepEqual(classify(keys, []).map((row) => row.present), [false, false, false]);
  assert.throws(() => classify(keys, [keys[1].xdr, keys[1].xdr]), /Unexpected/);
  assert.throws(() => classify(keys, ['unrequested']), /Unexpected/);
});

test('keeps the exercise offline and correlates absence with label and durability', async () => {
  const disallow: typeof fetch = async () => { throw new Error('Unexpected network request'); };
  const result = await lookup(exercise, 'exercise', disallow);
  assert.equal(result.ledger, null);
  assert.deepEqual(result.rows.map((row) => row.present), [false, true, false]);
  for (const query of [{ ...exercise, label: 'Other' }, { ...exercise, durability: 'temporary' } as const]) {
    assert.deepEqual((await lookup(query, 'exercise', disallow)).rows.map((row) => row.present), [false, false, false]);
  }
});

test('sends one Testnet batch and maps only the exact returned keys', async () => {
  let calls = 0;
  const keys = encodeKeys(reference);
  const request: typeof fetch = async (input, init) => {
    calls += 1;
    assert.equal(input, TESTNET_RPC);
    assert.equal(init?.credentials, 'omit');
    assert.equal(init?.redirect, 'error');
    assert.ok(init?.signal instanceof AbortSignal);
    assert.equal(init?.method, 'POST');
    assert.deepEqual(JSON.parse(String(init?.body)), {
      jsonrpc: '2.0', id: 1, method: 'getLedgerEntries',
      params: { keys: keys.map((key) => key.xdr), xdrFormat: 'base64' },
    });
    return Response.json({ jsonrpc: '2.0', id: 1, result: { entries: [{ key: keys[1].xdr }], latestLedger: 42 } });
  };
  const result = await lookup(reference, 'testnet', request);
  assert.equal(calls, 1);
  assert.equal(result.ledger, 42);
  assert.deepEqual(result.rows.map((row) => row.present), [false, true, false]);
});

test('accepts explicit empty results, rejects bad replies and forwards the bounded abort', async (context) => {
  const envelope = { jsonrpc: '2.0', id: 1 };
  const empty = await lookup(reference, 'testnet', async () =>
    Response.json({ ...envelope, result: { entries: [], latestLedger: 42 } }));
  assert.deepEqual(empty.rows.map((row) => row.present), [false, false, false]);
  const omitted = await lookup(reference, 'testnet', async () =>
    Response.json({ ...envelope, result: { latestLedger: 42 } }));
  assert.deepEqual(omitted.rows.map((row) => row.present), [false, false, false]);
  const scenarios: Array<() => Promise<Response>> = [
    async () => new Response('Bad request', { status: 400 }),
    async () => new Response('Not JSON'),
    async () => Response.json({ ...envelope, id: 9, result: { entries: [], latestLedger: 42 } }),
    async () => Response.json({ ...envelope, error: { code: -32602 } }),
    async () => Response.json({ ...envelope, result: { entries: null, latestLedger: 42 } }),
    async () => Response.json({ ...envelope, result: { entries: [{}], latestLedger: 42 } }),
    async () => Response.json({ ...envelope, result: { entries: [], latestLedger: 0 } }),
  ];
  for (const bad of scenarios) await assert.rejects(lookup(reference, 'testnet', bad));

  const controller = new AbortController();
  context.mock.method(AbortSignal, 'timeout', (milliseconds: number) => {
    assert.equal(milliseconds, 8000);
    return controller.signal;
  });
  await assert.rejects(lookup(reference, 'testnet', async (_url, init) => {
    assert.equal(init?.signal, controller.signal);
    return new Promise<Response>((_resolve, reject) => {
      controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true });
      setTimeout(() => controller.abort(new DOMException('The request timed out', 'TimeoutError')), 1);
    });
  }), { name: 'TimeoutError' });
});
```

Generate `package-lock.json` with `npm.cmd install --ignore-scripts --no-audit --no-fund`.

- [ ] **Step 2: Prove the test fails**
  Run: `npm.cmd test`
  Expected: FAIL because `src/lookup.ts` does not exist.

- [ ] **Step 3: Implement the lookup**

File `src/lookup.ts`.

```ts
import { Address, StrKey, xdr } from '@stellar/stellar-sdk';

export type KeyType = 'string' | 'symbol' | 'bytes';
export type Durability = 'persistent' | 'temporary';
export type Mode = 'exercise' | 'testnet';
export interface Query {
  readonly label: string;
  readonly contract: string;
  readonly durability: Durability;
}
export interface TypedKey {
  readonly type: KeyType;
  readonly xdr: string;
}
export interface Result {
  readonly rows: readonly { readonly type: KeyType; readonly present: boolean }[];
  readonly ledger: number | null;
}
export class InputError extends Error {}

export const TESTNET_RPC = 'https://soroban-testnet.stellar.org';
const requestId = 1;

export const exercise: Query = {
  label: 'TideRoom',
  contract: StrKey.encodeContract(new Uint8Array(32).fill(11)),
  durability: 'persistent',
};

export const reference: Query = {
  label: 'ResList',
  contract: 'CBCSZFHUDA66JNQYO62I2RG7CD4GHHZYKGH5VETUI4LHA6GMGU3CGZHD',
  durability: 'persistent',
};

export function encodeKeys(query: Query): readonly TypedKey[] {
  if (query.label.length < 1 || query.label.length > 32 || /[^A-Za-z0-9_]/.test(query.label)) {
    throw new InputError('Use 1–32 letters, digits or underscores for the label.');
  }
  if (!StrKey.isValidContract(query.contract)) {
    throw new InputError('Enter a valid Stellar contract ID beginning with C.');
  }
  if (query.durability !== 'persistent' && query.durability !== 'temporary') {
    throw new InputError('Select a storage durability.');
  }

  const label = query.label;
  const contract = new Address(query.contract).toScAddress();
  const durability = xdr.ContractDataDurability[query.durability];
  const variants: readonly (readonly [KeyType, xdr.ScVal])[] = [
    ['string', xdr.ScVal.scvString(label)],
    ['symbol', xdr.ScVal.scvSymbol(label)],
    ['bytes', xdr.ScVal.scvBytes(new TextEncoder().encode(label))],
  ];
  return variants.map(([type, key]) => ({
    type,
    xdr: xdr.LedgerKey.contractData(
      new xdr.LedgerKeyContractData({ contract, key, durability }),
    ).toXDR('base64'),
  }));
}

export function classify(keys: readonly TypedKey[], returned: readonly string[]): Result['rows'] {
  const requested = new Set(keys.map((key) => key.xdr));
  const found = new Set<string>();
  for (const key of returned) {
    if (!requested.has(key) || found.has(key)) throw new Error('Unexpected ledger keys returned');
    found.add(key);
  }
  return keys.map((key) => ({ type: key.type, present: found.has(key.xdr) }));
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function queryTestnet(keys: readonly TypedKey[], request: typeof fetch): Promise<Result> {
  const response = await request(TESTNET_RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: requestId,
      method: 'getLedgerEntries',
      params: { keys: keys.map((key) => key.xdr), xdrFormat: 'base64' },
    }),
  });
  if (!response.ok) throw new Error('Testnet request failed');

  const payload: unknown = await response.json();
  if (!record(payload) || payload.jsonrpc !== '2.0' || payload.id !== requestId ||
      Object.hasOwn(payload, 'error') || !record(payload.result)) {
    throw new Error('Invalid Testnet reply');
  }
  const { entries, latestLedger } = payload.result;
  if ((entries !== undefined && !Array.isArray(entries)) || typeof latestLedger !== 'number' ||
      !Number.isSafeInteger(latestLedger) || latestLedger < 1) {
    throw new Error('Invalid Testnet result');
  }
  const returned = (entries ?? []).map((entry: unknown) => {
    if (!record(entry) || typeof entry.key !== 'string') throw new Error('Invalid entry key');
    return entry.key;
  });
  return { rows: classify(keys, returned), ledger: latestLedger };
}

export async function lookup(query: Query, mode: Mode, request: typeof fetch = fetch): Promise<Result> {
  const keys = encodeKeys(query);
  if (mode === 'testnet') return queryTestnet(keys, request);
  const syntheticSymbol = encodeKeys(exercise)[1].xdr;
  const returned = keys.some((key) => key.xdr === syntheticSymbol) ? [syntheticSymbol] : [];
  return { rows: classify(keys, returned), ledger: null };
}
```

- [ ] **Step 4: Run to confirm it passes**
  Run: `npm.cmd run check`
  Expected: # pass 6

- [ ] **Step 5: Commit (kernel-performed)**
  Message: `feat: compare exact Stellar typed storage keys`

---

### Task 2: Build the library operator panel

**Files:**
- Create: `index.html`
- Create: `src/style.css`
- Create: `src/main.ts`

**Depends on:** Task 1
**Effort:** medium
**Provides:** `local Type Cabinet operator panel at /`
**Requires:** `lookup(query: Query, mode: Mode, request?: typeof fetch): Promise<Result>`, `exercise: Query`, `reference: Query`, `InputError extends Error`, `Query`, `Mode`

The required upstream contract is `lookup(query: Query, mode: Mode, request?: typeof fetch): Promise<Result>`, `exercise: Query` and `reference: Query`. The module also exports `class InputError extends Error`. Query contains readonly strings `label`, `contract`, and `durability: 'persistent' | 'temporary'`. Mode is `'exercise' | 'testnet'`. Result has `rows: readonly { type: 'string' | 'symbol' | 'bytes'; present: boolean }[]` and `ledger: number | null`.

- [ ] **Step 1: Confirm the app has no build entry**
  Run: `npm.cmd run build`
  Expected: FAIL because Vite cannot resolve index.html.

- [ ] **Step 2: Add the panel**

File `index.html`.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Check how a workshop label is typed in Stellar contract storage.">
  <title>Type Cabinet</title>
  <link rel="stylesheet" href="/src/style.css">
</head>
<body>
  <main>
    <header>
      <h1>Type Cabinet</h1>
      <p>Find which key type a workshop label uses in Stellar contract storage.</p>
    </header>
    <form id="lookup" novalidate>
      <fieldset id="inputs">
        <legend>Look up a label</legend>
        <label for="source">Source</label>
        <select id="source">
          <option value="exercise">Library exercise</option>
          <option value="testnet">Public Stellar Testnet</option>
        </select>
        <p id="source-note" class="note"></p>
        <label for="label">Workshop label</label>
        <input id="label" autocomplete="off" spellcheck="false" aria-describedby="label-help">
        <p id="label-help" class="note">1–32 letters, digits or underscores. Case counts.</p>
        <label for="contract">Contract ID</label>
        <input id="contract" autocomplete="off" spellcheck="false">
        <label for="durability">Storage durability</label>
        <select id="durability">
          <option value="persistent">Persistent</option>
          <option value="temporary">Temporary</option>
        </select>
        <button type="submit">Look up label</button>
      </fieldset>
    </form>
    <section aria-labelledby="result-title">
      <h2 id="result-title">Key matches</h2>
      <p id="status" role="status" aria-live="polite" aria-atomic="true"></p>
      <table>
        <thead><tr><th scope="col">Key type</th><th scope="col">Result</th></tr></thead>
        <tbody>
          <tr><th scope="row">String</th><td id="string">—</td></tr>
          <tr><th scope="row">Symbol</th><td id="symbol">—</td></tr>
          <tr><th scope="row">Bytes</th><td id="bytes">—</td></tr>
        </tbody>
      </table>
    </section>
    <noscript><p>JavaScript is needed for the lookup.</p></noscript>
  </main>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

File `src/style.css`.

```css
:root {
  color-scheme: light;
  font-family: system-ui, sans-serif;
  background: #f3ecdb;
  color: #29231c;
}
body { margin: 0; }
main { width: min(calc(100% - 2rem), 42rem); margin: 3rem auto; }
header { margin-bottom: 2rem; }
h1 { margin: 0; font: 700 clamp(2.5rem, 9vw, 4.25rem)/1 Georgia, serif; }
h2 { margin-top: 0; font: 700 1.65rem Georgia, serif; }
p { line-height: 1.5; }
fieldset, section {
  display: grid;
  gap: 0.45rem;
  min-inline-size: 0;
  box-sizing: border-box;
  background: #fffcf5;
  border: 1px solid #99896f;
  border-radius: 0.45rem;
  padding: clamp(1rem, 4vw, 1.6rem);
}
fieldset { margin: 0 0 1rem; }
legend { font-weight: 750; padding-inline: 0.35rem; }
label { margin-top: 0.45rem; font-weight: 650; }
input, select, button { min-width: 0; font: inherit; border-radius: 0.3rem; padding: 0.6rem 0.7rem; }
input, select { border: 1px solid #84745c; color: #252019; background: #fff; }
#contract { font-family: ui-monospace, monospace; }
button { justify-self: start; margin-top: 0.8rem; border: 1px solid #263b33; background: #263b33; color: #fff; cursor: pointer; }
:focus-visible { outline: 3px solid #794321; outline-offset: 3px; }
.note { margin: 0; color: #544631; font-size: 0.94rem; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 0.7rem 0.35rem; border-bottom: 1px solid #d8c9b1; }
.found { font-weight: 740; color: #18533d; }
```

File `src/main.ts`.

```ts
import { exercise, InputError, lookup, reference } from './lookup.ts';
import type { Mode, Query } from './lookup.ts';

const form = document.querySelector<HTMLFormElement>('#lookup');
const inputs = document.querySelector<HTMLFieldSetElement>('#inputs');
const source = document.querySelector<HTMLSelectElement>('#source');
const note = document.querySelector<HTMLParagraphElement>('#source-note');
const label = document.querySelector<HTMLInputElement>('#label');
const contract = document.querySelector<HTMLInputElement>('#contract');
const durability = document.querySelector<HTMLSelectElement>('#durability');
const status = document.querySelector<HTMLParagraphElement>('#status');
const rows = {
  string: document.querySelector<HTMLTableCellElement>('#string'),
  symbol: document.querySelector<HTMLTableCellElement>('#symbol'),
  bytes: document.querySelector<HTMLTableCellElement>('#bytes'),
};
if (!form || !inputs || !source || !note || !label || !contract || !durability || !status) {
  throw new Error('Lookup controls are missing');
}

function clearRows() {
  for (const cell of Object.values(rows)) {
    if (cell) {
      cell.textContent = '—';
      cell.classList.remove('found');
    }
  }
}

function setSource(query: Query, disclosure: string, fields: {
  label: HTMLInputElement;
  contract: HTMLInputElement;
  durability: HTMLSelectElement;
  note: HTMLElement;
  status: HTMLElement;
}) {
  fields.label.value = query.label;
  fields.contract.value = query.contract;
  fields.durability.value = query.durability;
  fields.note.textContent = disclosure;
  fields.status.textContent = 'Ready to look up the label.';
  clearRows();
}

const exerciseNote = 'Synthetic workshop data. The exercise works offline.';
const testnetNote = 'Read-only public Testnet. ResList uses a third-party reference contract, independently observed in Stellar Lab.';
const fields = { label, contract, durability, note, status };
source.addEventListener('change', () => {
  if (source.value === 'testnet') setSource(reference, testnetNote, fields);
  else setSource(exercise, exerciseNote, fields);
});
setSource(exercise, exerciseNote, fields);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (inputs.disabled) return;
  const query: Query = {
    label: label.value,
    contract: contract.value.trim(),
    durability: durability.value === 'temporary' ? 'temporary' : 'persistent',
  };
  const mode: Mode = source.value === 'testnet' ? 'testnet' : 'exercise';
  const submitter = event.submitter instanceof HTMLButtonElement ? event.submitter : null;
  clearRows();
  status.textContent = 'Looking up all three key types.';
  inputs.disabled = true;
  try {
    const result = await lookup(query, mode);
    const prefix = result.ledger === null ? 'Library exercise' : 'Public Testnet, ledger ' + result.ledger;
    const matches = result.rows.filter((row) => row.present).length;
    status.textContent = prefix + '. ' + (matches === 0 ? 'No exact key matched.'
      : matches === 1 ? 'One exact key matched.' : matches + ' exact keys matched.');
    for (const row of result.rows) {
      const cell = rows[row.type];
      if (cell) {
        cell.textContent = row.present ? 'Found' : 'No match';
        cell.classList.toggle('found', row.present);
      }
    }
  } catch (error) {
    status.textContent = error instanceof InputError ? error.message
      : 'The Testnet lookup could not be completed. Try again.';
  } finally {
    const focusWasLost = document.activeElement === document.body;
    inputs.disabled = false;
    if (focusWasLost) submitter?.focus();
  }
});
```

- [ ] **Step 3: Run to confirm it passes**
  Run: `npm.cmd run check && npm.cmd run build`
  Expected: built in

- [ ] **Step 4: Commit (kernel-performed)**
  Message: `feat: build the Type Cabinet operator panel`

---

### Task 3: Check the production build and keyboard diagnostic

**Files:**
- Create: `scripts/check-browser.mjs`

**Depends on:** Task 2
**Effort:** medium
**Provides:** `Type Cabinet private browser verification`
**Requires:** `local Type Cabinet operator panel at /`

Use the `local Type Cabinet operator panel at /` for the production browser check. The clean gate uses headless installed Chrome or Playwright Chromium. When needed, provision Playwright Chromium with `npm.cmd exec -- playwright install chromium`. The orchestrator independently reruns the live reference after verifying the deterministic gate, with `npm.cmd run test:browser -- --live`. Live public reference data may change, so record the result without forcing a fixed symbol match. The deterministic gate below injects a Testnet service failure and verifies the library exercise is offline.

- [ ] **Step 1: Confirm the browser gate is missing**
  Run: `npm.cmd run test:browser`
  Expected: FAIL because scripts/check-browser.mjs does not exist.

- [ ] **Step 2: Write the terminating browser check**

File `scripts/check-browser.mjs`.

```mjs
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
```

- [ ] **Step 3: Run to confirm it passes**
  Run: `npm.cmd ci --ignore-scripts --no-audit --no-fund && npm.cmd run check && npm.cmd run build && npm.cmd run test:browser`
  Expected: PASS Browser Type Cabinet keyboard and lookup states

- [ ] **Step 4: Commit (kernel-performed)**
  Message: `test: verify the Type Cabinet diagnostic in Chromium`

---

### Task 4: Document exact setup and the two data sources

**Files:**
- Modify: `README.md`

**Depends on:** Task 2, Task 3
**Effort:** medium
**Provides:** `R1-web-app v1 + event-overlay README`
**Requires:** `local Type Cabinet operator panel at /`, `Type Cabinet private browser verification`

The upstream outputs are the `local Type Cabinet operator panel at /` and `Type Cabinet private browser verification`. Use the passed prior gates as evidence for the verification paragraph. Apply R1-web-app v1 with the required `How to run` event overlay, exact headings and stamp below.

- [ ] **Step 1: Run the schema check on the bootstrap README**
  Run: `node -e "const a=require('node:fs').readFileSync('README.md','utf8').split(/\r?\n/);const mark=String.fromCharCode(96).repeat(3);let fence='';const h=[];for(const l of a){const t=l.trimStart();const m=t.startsWith(mark)?mark:t.startsWith('~~~')?'~~~':'';if(m){if(!fence)fence=m;else if(fence===m)fence='';continue;}if(!fence&&/^#{1,2} /.test(l))h.push(l);}const w=['# Type Cabinet','## Demo','## What it does','## Quickstart','## Built at Stellar Hacks: Full Orbit','## How it works','## Tech stack','## Run locally','## How to run','## License'];require('node:assert/strict').equal(a[0],'<!-- readme-schema: R1-web-app v1 + event-overlay -->');require('node:assert/strict').deepEqual(h,w);console.log('PASS')"`
  Expected: FAIL because the old README lacks the stamp.

- [ ] **Step 2: Write the README**

File `README.md`.

~~~~md
<!-- readme-schema: R1-web-app v1 + event-overlay -->
# Type Cabinet

See which Soroban key type a workshop label uses, with one read-only lookup.

## Demo

Open the local page and select **Look up label**. The synthetic TideRoom exercise shows one symbol match, with no string or bytes match. For a separate live reference, choose **Public Stellar Testnet** and rerun the lookup with the prefilled third-party ResList example. Its ledger state can change.

## What it does

A replacement library kiosk can miss a workshop if it uses a different storage key type. Type Cabinet encodes the same visible label as a string, a symbol and bytes, then checks all three at a chosen storage durability. It reports each match, including when several keys exist. Service or validation failures have their own status.

## Quickstart

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173.

## Built at Stellar Hacks: Full Orbit

Built for the open prize pool during the event. The project owner defined the concept. Codex assisted with design, implementation and verification.

## How it works

The app encodes and compares complete Stellar LedgerKeys. The library exercise uses a synthetic contract and runs offline. Public Testnet mode sends one read-only request to the fixed Stellar endpoint and reports exact key presence at the returned ledger. The reference contract is publicly observable third-party data. A missing key may be absent or archived.

## Tech stack

Stellar JavaScript SDK 17.4.0, strict TypeScript, Vite, Node and native browser controls.

## Run locally

Use Node 22.12 or later. The app needs no environment variables or credentials.

```sh
npm ci
npm run check
npm run build
npm run test:browser
```

The browser check uses Playwright Chromium or installed Chrome. To install Playwright Chromium, use `npm exec -- playwright install chromium`. To opt in to the real Testnet check after building, use `npm run test:browser -- --live`.

**Verified locally:** clean install, TypeScript, six tests, production build and Chromium keyboard checks at mobile width. The checks exercise the symbol result, missing result, input validation and public-service failure. The browser test inspects the live region; screen-reader speech remains unverified.

## How to run

Install with `npm ci`, then start the demo with `npm run dev`. No environment variables are required. In Windows PowerShell, use `npm.cmd` if your script settings block the npm shim.

## License

Private working repository. A public license is pending the release decision.
~~~~

- [ ] **Step 3: Run to confirm it passes**
  Run: `node -e "const a=require('node:fs').readFileSync('README.md','utf8').split(/\r?\n/);const mark=String.fromCharCode(96).repeat(3);let fence='';const h=[];for(const l of a){const t=l.trimStart();const m=t.startsWith(mark)?mark:t.startsWith('~~~')?'~~~':'';if(m){if(!fence)fence=m;else if(fence===m)fence='';continue;}if(!fence&&/^#{1,2} /.test(l))h.push(l);}const w=['# Type Cabinet','## Demo','## What it does','## Quickstart','## Built at Stellar Hacks: Full Orbit','## How it works','## Tech stack','## Run locally','## How to run','## License'];require('node:assert/strict').equal(a[0],'<!-- readme-schema: R1-web-app v1 + event-overlay -->');require('node:assert/strict').deepEqual(h,w);console.log('PASS')"`
  Expected: PASS

- [ ] **Step 4: Commit (kernel-performed)**
  Message: `docs: describe the Full Orbit Type Cabinet demo`
