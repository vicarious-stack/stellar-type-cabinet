# Type Cabinet design

## Goal

A library worker at a replacement kiosk can determine whether an existing workshop's Soroban storage key has the same visible label but a different representation. One label, one contract and one durability produce three independent results for string, symbol and bytes. A match reports the representation and presence of the exact key.

Full Orbit has one open prize pool and closes December 29, 2026 at 20:00 UTC. The owner explicitly authorized starting Step 1 and delegated design and private implementation decisions in this session. The accepted [Type Cabinet brief](../../idea-forge/2026-12-23-type-cabinet-brief.md) controls scope. The current architect session uses the owner-authorized current setting. The build system is pinned to `5c8eb43`.

## Design decisions

| Decision | Reason and source |
| --- | --- |
| Use one batch of three typed LedgerKeys | The Step 0 Lab comparison proved the same positive Testnet read with this batch. Three separate requests would mix responses from different ledgers. A general explorer requires expertise outside the operator task. |
| Offer an offline exercise and an explicit public Testnet read | The deterministic library exercise demonstrates the original kiosk failure. The attributable reference proves the format against live Testnet and can expire. The mode is explicit and there is no fallback between sources. |
| Accept Soroban symbol-compatible labels of 1–32 ASCII letters, digits or underscores | All three representations must carry exactly the same visible label. Spaces, punctuation and non-ASCII labels show a validation message. Strings and bytes use the entered label with no case or whitespace rewriting. |
| Remain a private static application | Use the event's Stellar SDK 17.4.0 and Node ≥22.12.0, strict TypeScript 5.9.3, Vite 7.3.0, native browser DOM and Chromium acceptance. There is no backend service, credential or deployment for this milestone. |

## Components and behavior

1. **Exact lookup.** Validate a Stellar contract ID, label and durability. Encode the label as a string, symbol and UTF-8 bytes using the Stellar SDK. Apply the same contract and durability to each LedgerKey and base64-encode each full key. A lookup returns explicit state for every row and a total. Three absent keys mean no match was observed at the selected durability and ledger. Several keys are shown separately with no inferred preferred match. Expired or archived entries are outside the diagnosis.
2. **Data sources.** The offline exercise preloads `TideRoom`, a synthetic contract ID and persistent storage. It contains only the exact symbol key. Nonmatching synthetic inputs can demonstrate no match. The public reference preloads `ResList` at `CBCSZFHUDA66JNQYO62I2RG7CD4GHHZYKGH5VETUI4LHA6GMGU3CGZHD`, persistent. Pressing the lookup button sends only the three encoded keys to Stellar's fixed public Testnet `getLedgerEntries` endpoint. The client checks the HTTP and JSON-RPC envelopes, ledger number and exact returned keys. Reject malformed, unexpected or duplicate keys and report RPC failure separately from absence. A bounded request timeout ends the busy state. Testnet is read-only and no wallet is needed.
3. **Operator panel.** The default exercise starts with a labeled input form and clear control to run the lookup. The source selector controls both disclosure and lookup. Switching source resets the form and displayed results. Use an accessible status region for loading, validation failures, service failures and the total. Display the three presence rows with text labels, including absent rows. Keep focus on controls and avoid exposing raw response contents. Disallow editing or source changes while a request is pending so results always match the submitted form.

## Verification

- Unit-test exact type discriminants and round-trips, equal visible payloads, independent present and absent matches, multiple matches, case sensitivity, input limits, durability and errors.
- Verify the Testnet request has one batch of exactly three keys and treats malformed, inconsistent, failed and timed-out responses as service errors. Unit tests use injected response fixtures. A separate opt-in real read verifies the publicly attributed reference without claiming its contract as project deployment.
- From a clean install, run strict type-check, full tests and production build. Browser-test the exercise at mobile width, keyboard focus and activation, the live status region, presence rows, blank or invalid inputs, and changing sources. Record whether screen-reader output was exercised.
- Use the R1 web-app README with the event's `How to run` section. State what is synthetic and what is read from public Testnet. State limits and actual verification. Complete the private submission draft with only release evidence left pending.

## Boundaries

The diagnostic reads existing data. It does not sign, deploy, migrate, restore archived data, discover other keys or operate on mainnet. There are no wallets, secret environment variables, public release or submission actions in the private build.
