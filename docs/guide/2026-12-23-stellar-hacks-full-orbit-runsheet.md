# Stellar Hacks Full Orbit — Type Cabinet runsheet

- **Repository** `vicarious-stack/stellar-type-cabinet`, private, supplied by the owner.
- **Event** Full Orbit, one open prize pool. Deadline 2026-12-29 20:00 UTC.
- **Rulebook** `bitnormie01/build-system` at `5c8eb43`.
- **Tollgate** [2026-12-23-tollgate.md](../tollgate/2026-12-23-tollgate.md).
- **Goal** Preserve Dot's Type Cabinet concept. A library staff member using a replacement kiosk should be able to learn whether the known workshop label was stored in Soroban with a different key type.
- **Scope** A Testnet read-only lookup across string, symbol and bytes for one label, contract and durability. Report exact presence per type and communicate absence and RPC failure separately. Excludes writing or migrating contract data and guessing other keys.

## Decisions

- Retain the previous adverse comparison as historical evidence. It was conducted under a different kickoff and private handoff process. The active kit's Step 0 convergence applies to a new comparison on the same problem.
- A single read-only batch from the visible label is the narrowest distinct continuation of the original idea. A general contract explorer overlaps Stellar Lab. An offline serializer alone cannot explain whether data is present. A migration assistant changes the requested scope and requires signing.
- The event makes video optional. Omitted for this resume. A submission or testnet write is a separate gate.

## Step 0 comparison resumed 2026-12-23

The relevant existing workflow is Stellar Lab's Contract Explorer plus its ledger-entry API form. The observed browser form supports several entries per request and takes a contract ID, typed ScVal or XDR, and durability for a Contract Data entry. Stellar CLI likewise documents a multiple-key batch from pre-encoded keys. The proposal's narrower interaction starts from one ordinary label and presents a side-by-side answer. Batch RPC is shared behavior, not itself a novelty claim.

| Published criterion | Comparison | Evidence |
| --- | --- | --- |
| Working product · 30 | Clear loss at the present checkpoint | Lab has a working public form. The proposed SDK mechanism ran, including a real three-key Testnet read, but there is no project UI or live workshop entry to exercise. |
| Innovation · 25 | Specific workflow edge, viable at probe level | One input can generate three exact candidate keys and retain their type identity. Lab's inspected form expects already typed or encoded inputs for each entry. |
| Market fit · 25 | Unverified | The replacement-kiosk use case is Dot's concept. No verified kiosk record, operator observation or usability comparison establishes a broader claim. |
| Code quality · 20 | Unverified | The SDK proves serialization and negative lookup semantics. No reviewed implementation or application-level error handling exists. |

### Reproduced feasibility

On Node 24.19.0 with `@stellar/stellar-sdk@17.4.0`, encoded the synthetic label `TideRoom` as `scvString`, `scvSymbol` and `scvBytes`. With the same address and persistent durability, all three ledger-key encodings were distinct and decoded back to the original visible label. In an in-memory fixture containing the symbol key, only that key matched. Testnet reported protocol 30 and accepted all three keys in one `getLedgerEntries` call. It returned zero entries for the synthetic contract address. This is feasibility evidence and a synthetic positive case, without an application acceptance or project deployment claim.

[Stellar Lab Contract Explorer](https://lab.stellar.org/smart-contracts/contract-explorer) · [Stellar Lab ledger-entry form](https://lab.stellar.org/endpoints/rpc/get-ledger-entries) · [Stellar storage keys](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/persisting-data) · [Stellar CLI batch example](https://developers.stellar.org/docs/build/guides/archival/keep-data-alive)

## Status and exact next action

- **0a DONE** by verified resource reuse.
- **0 PARTIAL / BLOCKED on comparative admission.** The current evidence does not meet the live Idea Forge requirement of a decisive win and no clear loss against the closest workflows. No accepted brief is released.
- **1 / 2 / 3** remain pending. **2.5** omitted as optional.
- **Next action:** reopen convergence when a runnable, authorized example or usable prior private comparison artifact demonstrates a positive typed-key diagnosis and closes the working-product comparison. Repeat the comparison against the same Lab workflow, then release one brief if it passes. Keep the original library kiosk problem.

## 2026-12-23 · Positive reference comparison and decision

Resumed the previous comparison without regenerating the historical field. The narrowed candidate still solves the replacement-kiosk lookup and distinguishes the three exact key representations.

| Run | Interaction | Result |
| --- | --- | --- |
| Type Cabinet SDK probe | Contract `CBCSZFHUDA66JNQYO62I2RG7CD4GHHZYKGH5VETUI4LHA6GMGU3CGZHD`, label `ResList`, persistent durability. The probe generated three LedgerKeys from one label and ran one read. | Ledger 6398337. String absent, symbol present, bytes absent. |
| Stellar Lab | Same contract, label and durability. Added three rows and pasted the three prepared XDR keys. Executed the same read. | Ledger 6398366. One returned entry, with symbol key `ResList`. |
| Library fixture | Synthetic persistent entry keyed by the symbol form of `TideRoom`. | Only the symbol form matched. |

The **idea-stage working-product comparison ties on the demonstrated lookup**. Both paths found the exact live entry. **Innovation wins for the narrow interaction** because the label yields three typed outcomes without supplying any encoded key. **Market fit wins for the stated operator task** because the input is the label the kiosk user knows. That observation is a task-fit comparison, with customer validation still open. **Code-quality feasibility ties for the tested case** because both used the documented RPC and agreed on the exact returned key. Product-level testing, maintainability review and app usability remain separate Step 2 checks.

The demonstrated advantage closes the prior concept comparison for the scoped diagnostic. Selected one [brief](../idea-forge/2026-12-23-type-cabinet-brief.md). The public contract belongs to a third party and is used as read-only reference material. No Testnet state changed. The event deadline allows a small private implementation of this bounded workflow.

**Next:** Step 1 architect intake from the selected brief. Obtain and review the design and executable plan before implementation. [Stellar Lab](https://lab.stellar.org/endpoints/rpc/get-ledger-entries) · [Stellar RPC](https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getLedgerEntries)

## 2026-12-23 · Type Cabinet architecture

The owner started Step 1 and delegated design choices. The spec preserves one label, three exact typed-key checks and the original kiosk example. The explicit source selector separates the offline fixture and read-only Testnet. The third-party reference is attributed, with release evidence left pending. Node 24.19.0, package pins and installed Chrome are available. The public RPC accepted browser CORS from loopback and returned a successful explicit empty result for a missing key. The plan covers the installed SDK's omitted-entries representation as well.

## 2026-12-23 · Private build green

Step 1 and all four Step 2 tasks are complete. The original kiosk workflow runs in the production browser bundle. The synthetic fixture and a separate public reference lookup returned the expected String, Symbol and Bytes result rows. Tests, build, browser and documentation gates were rerun by the orchestrator. The launch path and live receipt are in [PROGRESS.md](../../PROGRESS.md).
