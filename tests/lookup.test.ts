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
