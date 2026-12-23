# Type Cabinet — typed workshop lookup

## Problem

A library worker moves to a replacement kiosk. The workshop label is visible, but looking it up as text misses the same label stored under a different Soroban key type.

## Solution

Type Cabinet turns one visible label into string, symbol and byte LedgerKeys and compares their presence in one read-only Testnet lookup at a specified contract and durability.

## Must-have demo features

- Enter the label and contract once. Show an independently marked result for each type.
- Distinguish an empty result, several matches, invalid input, and RPC failure.
- Provide a labeled synthetic library exercise and an attributable, read-only public reference check.

## Target track

Stellar Hacks Full Orbit, single open pool. Soroban tooling for an operator troubleshooting workflow.

## Judging criteria

Working product 30, innovation 25, market fit 25, code quality 20. [Official rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules)

## Why it wins

Lab can run the same batch. The observed Lab workflow required three prepared XDR keys and interpretation of the response. The Type Cabinet probe started with one label and generated an explicit result for each representation. Both retrieved the same real Testnet key. The edge applies to this specific operator action. [Comparison record](../guide/2026-12-23-stellar-hacks-full-orbit-runsheet.md)

## Demo money shot

Enter the workshop label. The text and bytes rows show no match, while the symbol row identifies where the workshop was stored.

## Out of scope

Contract writes, migration, archived-entry inference, wallet access, payments, and key discovery beyond the three exact encodings.

## Feasibility notes

Node ≥22.12.0 and Stellar JS SDK 17.4.0. The RPC takes a list of serialized LedgerKeys. Match returned keys exactly against the requests. The deterministic workshop fixture protects the demo from the reference contract's changing ledger state. The public Testnet result is technical reference evidence. A project deployment remains a separate gate. [RPC contract](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getLedgerEntries)
