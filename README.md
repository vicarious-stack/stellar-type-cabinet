<!-- readme-schema: R1-web-app v1 + event-overlay -->
# Type Cabinet

See which Soroban key type a workshop label uses, with one read-only lookup.

## What it does

In Soroban contract storage, the text `TideRoom` stored as a string, as a symbol and as bytes makes three different keys. A replacement library kiosk that asks with the wrong type finds nothing, although the label looks right.

Type Cabinet encodes one visible label all three ways, checks all three at a chosen storage durability and reports each match, including when several keys exist. Input errors and service failures have their own messages.

## Who it is for

A library worker diagnosing a kiosk that cannot find a workshop, and the developer they hand the problem to. The workshop scenario is a synthetic teaching example, not a deployed library system.

## How to run

Requires Node 22.12 or later. No environment variables, wallet or credentials.

```sh
npm ci
npm run dev
```

`npm run dev` starts the demo at http://127.0.0.1:5173. In Windows PowerShell, use `npm.cmd` if your script settings block the npm shim.

## Demo

[Watch the demo video](https://github.com/vicarious-stack/stellar-type-cabinet/releases/tag/demo-walkthrough) (2:00, captioned MP4).

1. Select **Look up label**. The offline library exercise shows one symbol match and no string or bytes match.
2. Choose **Public Stellar Testnet**, enter contract `CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA` and label `TideRoom`, keep **Persistent**, and look up again. This reads this project's own contract and finds only the symbol.
3. The Testnet source pre-fills `ResList`, a publicly observable third-party contract, as a second live example. This project does not control it, so its state can change or expire.

## Testnet evidence

| What | Value |
| --- | --- |
| Contract | [`CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA`](https://lab.stellar.org/r/testnet/contract/CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA) |
| Creation transaction (ledger 6402497) | [`0dddf4ddef49cdc82a128d0820660381de0747c05e265f91029eaa7c114f993d`](https://stellar.expert/explorer/testnet/tx/0dddf4ddef49cdc82a128d0820660381de0747c05e265f91029eaa7c114f993d) |
| Storage lifetime extensions | [instance](https://stellar.expert/explorer/testnet/tx/d4630aae27d7ecf430814698187ee47d8d9cebbd54618acf2cb61b105c1e6f97), [entry](https://stellar.expert/explorer/testnet/tx/b68ab8fa62c7e71653e6c61b3a9ac1bfbacfaef663e6b398b02d665e66bf52b1), [code](https://stellar.expert/explorer/testnet/tx/b7a0c274994cf4923eb61d2e8230981cb78b36ea47760cfabfab1bc428c49f9a) |

Re-verify it from public data:

```sh
npm run verify:testnet
```

The command checks that the creation transaction hashes to the recorded value, that it created this contract from the recorded account and Wasm, that the deployed Wasm matches, and that the app's own lookup finds only the persistent symbol `TideRoom` with value `1`. It reads the transaction from Stellar RPC, or from Horizon once RPC has pruned it (public RPC keeps about seven days). The [recorded proof](docs/gates/testnet-proof.json) is kept in the repository.

The fixture's storage was extended to about ledger 9,513,500, roughly six months from 2026-12-23. A Testnet reset would remove it.

## Checks

```sh
npm run check
npm run build
npm run test:browser
```

These run TypeScript, six unit tests, a production build and a Chromium keyboard pass at mobile width covering the symbol result, a missing result, input validation and a public-service failure. The browser check uses Playwright Chromium or installed Chrome; `npm exec -- playwright install chromium` installs the former. After building, `npm run test:browser -- --live` makes one real Testnet read.

The proof contract has its own test (needs a Rust toolchain):

```sh
cargo test --locked --manifest-path contracts/testnet-proof/Cargo.toml
```

## How it works

The app builds the three complete Stellar `LedgerKey` values and compares the returned keys byte for byte. The library exercise uses a synthetic contract and runs offline. Testnet mode sends one `getLedgerEntries` request to the fixed public RPC endpoint and reports key presence at the returned ledger. It signs nothing and writes nothing.

## Tech stack

Stellar JavaScript SDK 17.4.0, strict TypeScript, Vite, Node, native browser controls and a Soroban SDK 30.0.0 proof contract.

## Limits

- The library exercise is synthetic data.
- A key that is not returned may be absent or archived; the app cannot tell which.
- Labels are limited to 1–32 letters, digits or underscores.
- Screen-reader speech has not been tested.
- The proof contract's Wasm digest was built on one Windows machine; a byte-identical rebuild elsewhere is unverified.

## Built at Stellar Hacks: Full Orbit

Built for the open prize pool during the event. The project owner defined the concept. AI coding agents (Codex, then Claude Code for the final pass) assisted with design, implementation and verification. Build records are under [`docs/`](docs/), and earlier stop and audit notes are kept as history under [`docs/history/`](docs/history/).

## License

[MIT](LICENSE).
