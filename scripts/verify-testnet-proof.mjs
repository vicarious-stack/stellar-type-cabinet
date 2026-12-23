import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Address, Networks, rpc, StrKey, TransactionBuilder, xdr } from '@stellar/stellar-sdk';
import { encodeKeys, lookup } from '../src/lookup.ts';

const [contract, hash, burner, wasmHash] = process.argv.slice(2);
const endpoint = 'https://soroban-testnet.stellar.org';
const server = new rpc.Server(endpoint, { timeout: 8000 });

assert(StrKey.isValidContract(contract), 'Expected a Stellar contract ID');
assert(StrKey.isValidEd25519PublicKey(burner), 'Expected the public burner address');
assert.match(hash ?? '', /^[a-f0-9]{64}$/, 'Expected a transaction hash');

const receipt = await server.getTransaction(hash);
assert.equal(receipt.status, rpc.Api.GetTransactionStatus.SUCCESS);
assert.equal(receipt.txHash, hash);
const envelope = TransactionBuilder.fromXDR(receipt.envelopeXdr.toXDR('base64'), Networks.TESTNET);
assert.equal(envelope.source, burner);
assert.equal(Buffer.from(envelope.hash()).toString('hex'), hash);

const proof = {
  network: 'Stellar Testnet',
  contract,
  sourceAccount: burner,
  transactionHash: hash,
  transactionLedger: receipt.ledger,
  closedAt: new Date(Number(receipt.createdAt) * 1000).toISOString(),
  status: receipt.status,
  envelopeXdr: receipt.envelopeXdr.toXDR('base64'),
  resultXdr: receipt.resultXdr.toXDR('base64'),
};

assert.match(wasmHash ?? '', /^[a-f0-9]{64}$/, 'Expected a Wasm SHA-256');
assert.equal(receipt.returnValue?.type, 'scvAddress', 'Expected a contract creation receipt');
assert.equal(Address.fromScAddress(receipt.returnValue.address).toString(), contract);
const wasm = await server.getContractWasmByContractId(contract);
assert.equal(createHash('sha256').update(wasm).digest('hex'), wasmHash);
proof.wasmSha256 = wasmHash;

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

process.stdout.write(JSON.stringify({ ...proof, query, keys, lookup: lookupResult, entry }, null, 2) + '\n');
