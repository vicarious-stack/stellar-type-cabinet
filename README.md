<!-- readme-schema: R1-web-app v1 + event-overlay -->
# Type Cabinet

See which Soroban key type a workshop label uses, with one read-only lookup.

## Demo

Open the local page and select **Look up label**. The synthetic TideRoom exercise shows one symbol match, with no string or bytes match. For a separate live reference, choose **Public Stellar Testnet** and rerun the lookup with the prefilled third-party ResList example. Its ledger state can change.

The project-owned Testnet exercise uses persistent `TideRoom` in the [Type Cabinet proof contract](https://lab.stellar.org/r/testnet/contract/CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA). Select **Public Stellar Testnet**, enter that contract and label, and choose **Look up label**. The verified result was string absent, symbol present and bytes absent at ledger 6402501. [Proof and replay details](docs/gates/submission-draft.md)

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
