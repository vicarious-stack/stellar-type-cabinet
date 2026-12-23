# Type Cabinet Testnet Proof Implementation Plan

**Goal:** Prepare independently checkable Stellar Testnet evidence for the existing private app.
**Architecture:** The fixture constructor writes one persistent Symbol TideRoom with the value 1. A read-only command calls the shipped lookup for that label and uses the same request to preserve its public RPC result. The only positive result must be the symbol.
**Tech Stack:** Rust 1.93.0, the wasm32v1-none target, soroban-sdk 30.0.0, Stellar CLI 30.0.1, Stellar JS SDK 17.4.0 and Node 24.
**Source spec:** docs/superpowers/specs/2026-12-23-type-cabinet-design.md

The project burner uses the Stellar CLI secure store. Proof verification accepts public values only. The gate concierge controls account creation, Friendbot and all transaction sends. Publication and organizer filing are held by the owner.

---

### Task 5: Build the local Testnet proof fixture and read-only verifier

**Files:**
- Create: `contracts/testnet-proof/.gitignore`
- Create: `contracts/testnet-proof/Cargo.toml`
- Create: `contracts/testnet-proof/Cargo.lock`
- Create: `contracts/testnet-proof/src/lib.rs`
- Create: `scripts/verify-testnet-proof.mjs`

**Depends on:** Task 1
**Effort:** medium
**Provides:** `Locked Type Cabinet fixture Wasm and read-only verifier`
**Requires:** `lookup(query: Query, mode: Mode, request?: typeof fetch): Promise<Result>`

- [ ] **Step 1: Add the isolated contract and local fixture assertion**

The fixture constructor writes one persistent Symbol TideRoom with the value 1. A read-only command calls the shipped lookup for that label and uses the same request to preserve its public RPC result. The only positive result must be the symbol.
Use an isolated cdylib crate with a locked dependency graph, pin the Soroban SDK and keep Cargo outputs out of Git. Exercise the emitted event shape or exclusive typed storage in the Soroban test host.

File `contracts/testnet-proof/.gitignore`.

```text
target/
test_snapshots/
```

File `contracts/testnet-proof/Cargo.toml`.

```toml
[package]
name = "type-cabinet-proof"
version = "0.1.0"
edition = "2021"
publish = false

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
soroban-sdk = "=30.0.0"

[dev-dependencies]
soroban-sdk = { version = "=30.0.0", features = ["testutils"] }

[profile.release]
opt-level = "z"
overflow-checks = true
strip = "symbols"
lto = true
codegen-units = 1
panic = "abort"
```

File `contracts/testnet-proof/src/lib.rs`.

```rust
#![no_std]

use soroban_sdk::{contract, contractimpl, symbol_short, Env};

#[contract]
pub struct TypeCabinetProof;

#[contractimpl]
impl TypeCabinetProof {
    pub fn __constructor(env: Env) {
        env.storage().persistent().set(&symbol_short!("TideRoom"), &1u32);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::{Bytes, String};

    #[test]
    fn constructor_seeds_only_the_persistent_symbol() {
        let env = Env::default();
        let contract = env.register(TypeCabinetProof, ());
        env.as_contract(&contract, || {
            let persistent = env.storage().persistent();
            assert_eq!(persistent.get::<_, u32>(&symbol_short!("TideRoom")), Some(1));
            assert!(!persistent.has(&String::from_str(&env, "TideRoom")));
            assert!(!persistent.has(&Bytes::from_slice(&env, b"TideRoom")));
            assert!(!env.storage().temporary().has(&symbol_short!("TideRoom")));
        });
    }
}
```

File `scripts/verify-testnet-proof.mjs`.

```js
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
```


- [ ] **Step 2: Build and check the unsigned proof artifacts**

Generate the dependency lockfile with `cargo generate-lockfile --manifest-path contracts/testnet-proof/Cargo.toml`, then run the locked native test and wasm32v1-none release build. Add a read-only check using Testnet RPC and the shipped application path. The verifier must reject a failed receipt, hash mismatch or signer mismatch before it records any project result. Check its local invalid-input behavior, then run the app check and build.

- [ ] **Step 3: Run the verification gate**
      Run: `cargo test --locked --manifest-path contracts/testnet-proof/Cargo.toml && stellar contract build --locked --optimize=false --manifest-path contracts/testnet-proof/Cargo.toml && npm.cmd run check && npm.cmd run build`
      Expected: PASS — test result: ok

- [ ] **Step 4: Commit (kernel-performed — no agent runs this)**
      The kernel verifies and scopes the commit to the declared files.
      Message: `feat: prepare the project Testnet proof fixture`

### Task 6: Deploy and verify the owned Testnet contract

**Files:**
- Create: `docs/gates/testnet-proof.json`
- Modify: `docs/gates/2026-12-23-gate-ledger.md`
- Modify: `docs/gates/submission-draft.md`
- Modify: `README.md`
- Modify: `PROGRESS.md`

**Depends on:** Task 5
**Effort:** high
**Model tier:** top
**Provides:** `Successful deployment receipt and project contract ID`
**Requires:** `Locked Type Cabinet fixture Wasm and read-only verifier`

- [ ] **Step 1: Deploy under the consented project account**

After the recorded wallet and faucet gates both pass, use `stellar contract deploy --wasm <verified-wasm> --source-account <project-burner-alias> --network testnet`. Cross-check the printed contract ID and deployment hash against RPC, the transaction source, the on-chain instance Wasm hash and the local release digest.

- [ ] **Step 2: Persist and push the public receipt facts**

Run the verifier for the new contract, verify the single-ledger typed results and store the public receipt excerpt. Update the draft, README, gate ledger and progress file with the checked evidence.

- [ ] **Step 3: Run the verification gate**
      Run: `node scripts/verify-testnet-proof.mjs $env:PROOF_CONTRACT_ID $env:PROOF_DEPLOY_TX $env:PROOF_BURNER_ADDRESS $env:PROOF_WASM_SHA256`
      Expected: PASS — wasmSha256

- [ ] **Step 4: Commit (kernel-performed — no agent runs this)**
      The kernel verifies and scopes the commit to the declared files.
      Message: `Step 3: Record verified owned Testnet deployment`
