# Type Cabinet — private Full Orbit draft

| Field | Draft value |
| --- | --- |
| Project | Type Cabinet |
| One-line summary | One visible workshop label resolves to three exact Stellar storage-key checks. |
| Description | Type Cabinet helps a library worker diagnose a replacement kiosk lookup. It compares string, symbol and byte storage keys in one read. The offline library exercise is synthetic. Live Testnet mode reads an openly attributed third-party reference. |
| Event and track | Stellar Hacks Full Orbit, open pool |
| Stack | Stellar JavaScript SDK 17.4.0, strict TypeScript, Vite, Node and native browser controls |
| Team and contribution | Project owner, with AI-assisted architecture, implementation and verification. The authorized entrant confirms the platform team details when filing. |
| Run instructions | Install with `npm ci`, start with `npm run dev`, open http://127.0.0.1:5173 and select **Look up label**. No environment variables are required. |
| Demo video | The official event allows entries without a video. |

TBD-post-build: public repository URL

### Project-owned Stellar Testnet evidence

- Contract [`CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA`](https://lab.stellar.org/r/testnet/contract/CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA).
- Successful creation [`0dddf4ddef49cdc82a128d0820660381de0747c05e265f91029eaa7c114f993d`](https://stellar.expert/explorer/testnet/tx/0dddf4ddef49cdc82a128d0820660381de0747c05e265f91029eaa7c114f993d) at ledger 6402497.
- The project burner signed the creation transaction. RPC confirmed the contract's Wasm matched the reviewed build.
- The shipped lookup checked persistent `TideRoom` at ledger 6402501 and returned string absent, symbol present and bytes absent. The symbol entry held `1` as a Stellar `u32`. The [verification record](testnet-proof.json) retains the receipt and exact ledger keys.

Filing is held by the owner. A public repository URL and license are pending the release decision. [Official submission details](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
