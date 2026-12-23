# Type Cabinet Step 3 gate ledger

Updated 2026-12-23 UTC. Closing pass. GitHub reports `vicarious-stack` as the active account. The in-app browser reached the official Stellar deployment guide. This pass uses a CLI credential-store identity. Provider signup, browser wallet installation, and email access are outside the proof path. [Stellar deployment guide](https://developers.stellar.org/docs/build/smart-contracts/getting-started/deploy-to-testnet)

| Gate | Pass and tier | Tool plan and success evidence | Risk | Status |
| --- | --- | --- | --- | --- |
| 1. Create this project's Testnet burner | Closing · A, CLI and OS credential store | Stellar CLI `keys generate full-orbit-type-cabinet --network testnet --secure-store`, then `keys address full-orbit-type-cabinet`. Record the public address and credential-store alias. | Fresh identity for this project. | Pending named consent. |
| 2. Fund the burner with Stellar Friendbot | Closing · A, public faucet | Official Testnet Friendbot with the public address as its only input. Record the funding hash and check the account through Testnet RPC. | Faucet-issued test XLM. A repeated claim or cooldown may be rejected. | Pending named consent and Gate 1. |
| 3. Deploy and verify the owned typed-key fixture | Closing · A, Stellar CLI and Testnet RPC | Deploy the pinned fixture Wasm as the project burner. The constructor writes persistent `Symbol("TideRoom")`. Verify successful deployment and query string, symbol and bytes through the shipped lookup. Record contract ID, deployment transaction, Wasm hash and one-ledger result. | Public Testnet contract contains one fixed synthetic datum. | Proof requested. Pending named execution approval and local build verification. |
| 5. Set licensing and make source public | Closing · A, GitHub CLI | Confirm licensing and re-check acting GitHub identity before changing visibility. Verify anonymous read access afterwards. | Makes the source and repo history public. | Held by owner. |
| 6. Fill the DoraHacks form | Closing · A, granted browser | Match the authorized live DoraHacks identity, then prepare the platform form using the repo draft, current public URL and proof. | Shares entry details with the organizer. | Held by owner. |
| 7. Submit the entry | Closing · C while owner holds filing | After separate release and identity verification, the owner controls the final Submit action and confirmation. | Finalizes an organizer-facing entry. | Held by owner. |

Proposed order is 1 → 2 → 3. The proof uses synthetic app data. Step 2.5 remains optional under the event rules. The repository is private. [Full Orbit requirements](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
