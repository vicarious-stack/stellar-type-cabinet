// Re-verify the project-owned Testnet fixture from public data. Read-only, no wallet.
// Usage: node scripts/verify-testnet-proof.mjs [contract txHash sourceAccount wasmSha256]
// With no arguments it checks the values recorded in docs/gates/testnet-proof.json.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Address, Networks, rpc, StrKey, TransactionBuilder, xdr } from '@stellar/stellar-sdk';
import { encodeKeys, lookup, TESTNET_RPC } from '../src/lookup.ts';

const HORIZON = 'https://horizon-testnet.stellar.org';
const recorded = JSON.parse(readFileSync(new URL('../docs/gates/testnet-proof.json', import.meta.url), 'utf8'));
const [
  contract = recorded.contract,
  hash = recorded.transactionHash,
  burner = recorded.sourceAccount,
  wasmHash = recorded.wasmSha256,
] = process.argv.slice(2);
const server = new rpc.Server(TESTNET_RPC, { timeout: 8000 });
const sha256 = (bytes) => createHash('sha256').update(bytes).digest();

assert(StrKey.isValidContract(contract), 'Expected a Stellar contract ID');
assert(StrKey.isValidEd25519PublicKey(burner), 'Expected the public burner address');
assert.match(hash, /^[a-f0-9]{64}$/, 'Expected a transaction hash');
assert.match(wasmHash, /^[a-f0-9]{64}$/, 'Expected a Wasm SHA-256');

// Public RPC keeps about seven days of transactions; Horizon keeps the full Testnet history.
async function fetchCreation() {
  const receipt = await server.getTransaction(hash);
  if (receipt.status !== rpc.Api.GetTransactionStatus.NOT_FOUND) {
    assert.equal(receipt.status, rpc.Api.GetTransactionStatus.SUCCESS);
    return {
      transactionSource: 'rpc',
      transactionLedger: receipt.ledger,
      closedAt: new Date(Number(receipt.createdAt) * 1000).toISOString(),
      envelopeXdr: receipt.envelopeXdr.toXDR('base64'),
      resultXdr: receipt.resultXdr.toXDR('base64'),
    };
  }
  const response = await fetch(`${HORIZON}/transactions/${hash}`, { signal: AbortSignal.timeout(8000) });
  assert.equal(response.status, 200, 'Neither Stellar RPC nor Horizon returned the transaction');
  const record = await response.json();
  assert.equal(record.successful, true);
  return {
    transactionSource: 'horizon',
    transactionLedger: record.ledger,
    closedAt: record.created_at,
    envelopeXdr: record.envelope_xdr,
    resultXdr: record.result_xdr,
  };
}

const creation = await fetchCreation();

// The envelope must hash to the claimed transaction, so either source is checked the same way.
const envelope = TransactionBuilder.fromXDR(creation.envelopeXdr, Networks.TESTNET);
assert.equal(Buffer.from(envelope.hash()).toString('hex'), hash);
assert.equal(envelope.source, burner);
assert.equal(envelope.operations.length, 1);
const [operation] = envelope.operations;
assert.equal(operation.type, 'invokeHostFunction', 'Expected a contract creation');
const create = operation.func.createContract ?? operation.func.createContractV2;
assert(create, 'Expected a contract creation');

// A contract ID is the hash of its creation preimage, which ties this transaction to the contract.
const preimage = xdr.HashIdPreimage.envelopeTypeContractId(new xdr.HashIdPreimageContractId({
  networkId: sha256(Networks.TESTNET),
  contractIdPreimage: create.contractIdPreimage,
}));
assert.equal(StrKey.encodeContract(sha256(preimage.toXDR())), contract);
assert.equal(Address.fromScAddress(create.contractIdPreimage.fromAddress.address).toString(), burner);
assert.equal(Buffer.from(create.executable.wasmHash.value).toString('hex'), wasmHash);
const wasm = await server.getContractWasmByContractId(contract);
assert.equal(sha256(wasm).toString('hex'), wasmHash);

const query = { label: 'TideRoom', contract, durability: 'persistent' };
let ledgerResult;
const lookupResult = await lookup(query, 'testnet', async (url, options) => {
  const response = await fetch(url, options);
  ledgerResult = (await response.clone().json()).result;
  return response;
});

assert.deepEqual(lookupResult.rows, [
  { type: 'string', present: false },
  { type: 'symbol', present: true },
  { type: 'bytes', present: false },
]);
assert.equal(ledgerResult.latestLedger, lookupResult.ledger);
const keys = encodeKeys(query);
const [entry] = ledgerResult.entries;
assert.equal(entry.key, keys[1].xdr);
const value = xdr.LedgerEntryData.fromXDR(entry.xdr, 'base64').contractData.val;
assert.equal(value.type, 'scvU32');
assert.equal(value.u32, 1);

const proof = {
  network: 'Stellar Testnet',
  contract,
  sourceAccount: burner,
  transactionHash: hash,
  status: 'SUCCESS',
  ...creation,
  wasmSha256: wasmHash,
};
process.stdout.write(JSON.stringify({ ...proof, query, keys, lookup: lookupResult, entry }, null, 2) + '\n');
console.error('PASS creation transaction, deployed Wasm and the three-key lookup match the record');
