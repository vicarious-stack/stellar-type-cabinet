# Type Cabinet — DoraHacks submission draft

Ready to paste. The entrant signs in, checks the team fields and presses Submit; none of that has been done. Deadline 2026-12-29 20:00 UTC.

| Field | Value |
| --- | --- |
| Project name | Type Cabinet |
| One-line summary | See which Soroban storage-key type a label uses: string, symbol or bytes, in one read-only lookup. |
| Repository | https://github.com/vicarious-stack/stellar-type-cabinet |
| Network | Stellar Testnet |
| Contract ID | CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA |
| Transaction hash | 0dddf4ddef49cdc82a128d0820660381de0747c05e265f91029eaa7c114f993d |
| Stack | Stellar JavaScript SDK 17.4.0, strict TypeScript, Vite, Soroban SDK 30.0.0 |
| License | MIT |
| Demo video | [Captioned demo video](https://github.com/vicarious-stack/stellar-type-cabinet/releases/tag/demo-walkthrough) |
| Team | Fill from the entrant's profile |

## Description (paste below)

**The problem.** In Soroban contract storage, the same visible label stored as a string, a symbol or bytes makes three different keys. A replacement library kiosk can miss a workshop because it asks with the wrong type, although the label looks right.

**What it does.** Type Cabinet encodes one label all three ways, checks all three in a single read-only request and reports each exact match, including when several exist. It is for the person diagnosing the failed lookup and the developer who has to fix it.

**Try it.** `npm ci`, then `npm run dev`, open http://127.0.0.1:5173 and select **Look up label**. The default exercise works offline with synthetic data. For the live fixture, choose **Public Stellar Testnet**, enter contract `CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA` and label `TideRoom`: only the symbol key is found. No wallet or environment variables are needed.

**Verify it.** `npm run verify:testnet` re-checks the creation transaction, the deployed Wasm and the three-key lookup from public data.

**Limits.** The library scenario is a synthetic example. A key that is not returned may be absent or archived. A Testnet reset would remove the fixture. Screen-reader speech is untested.

## Links

- Source and run instructions: https://github.com/vicarious-stack/stellar-type-cabinet
- Contract: https://lab.stellar.org/r/testnet/contract/CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA
- Creation transaction: https://stellar.expert/explorer/testnet/tx/0dddf4ddef49cdc82a128d0820660381de0747c05e265f91029eaa7c114f993d
- Recorded proof: [testnet-proof.json](testnet-proof.json)

Official requirements: https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail
