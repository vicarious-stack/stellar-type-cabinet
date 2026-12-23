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
