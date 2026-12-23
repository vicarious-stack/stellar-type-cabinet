# Type Cabinet Step 3 gate ledger

Updated 2026-12-23 UTC. Closing pass. GitHub reports `vicarious-stack` as the active account. The in-app browser reached the official Stellar deployment guide. This pass uses a CLI credential-store identity. Provider signup, browser wallet installation, and email access are outside the proof path. [Stellar deployment guide](https://developers.stellar.org/docs/build/smart-contracts/getting-started/deploy-to-testnet)

| Gate | Pass and tier | Tool plan and success evidence | Risk | Status |
| --- | --- | --- | --- | --- |
| 1. Create this project's Testnet burner | Closing · A, CLI and OS credential store | Stellar CLI `keys generate full-orbit-type-cabinet --network testnet --secure-store`, then `keys address full-orbit-type-cabinet`. Record the public address and credential-store alias. | Fresh identity for this project. | Done. Authorized 2026-12-23. OS credential-store identity verified; public address `GCP7AMVQMRJFK52P7M4U2U42NPS6NCLYAY4FZHTQKICJS6GZ3HWCIFPF`. |
| 2. Fund the burner with Stellar Friendbot | Closing · A, public faucet | Official Testnet Friendbot with the public address as its only input. Record the funding hash and check the account through Testnet RPC. | Faucet-issued test XLM. A repeated claim or cooldown may be rejected. | Done. Official Friendbot sent 10,000 test XLM without login. The create-account transaction `592a27c37af256c0ff3a42a7a1183e3167ea6247cd93dc7ab5b0cdb9057fb94b` succeeded at ledger 6402402. Testnet RPC found the funded burner. Cooldown untested. |
| 3. `cabinet:6` Deploy and verify the owned typed-key fixture | Closing · A, Stellar CLI and Testnet RPC | Deploy the pinned fixture Wasm as the project burner. The constructor writes persistent `Symbol("TideRoom")`. Verify successful deployment and query string, symbol and bytes through the shipped lookup. Record contract ID, deployment transaction, Wasm hash and one-ledger result. | Public Testnet contract contains one fixed synthetic datum. | Done. [Contract](https://lab.stellar.org/r/testnet/contract/CBYOE7W2ETXFWGDREGXT4P4M3CBXH6J6KOMJZ67QMARZCTESPCH4ZLUA) and [successful creation](https://stellar.expert/explorer/testnet/tx/0dddf4ddef49cdc82a128d0820660381de0747c05e265f91029eaa7c114f993d) at ledger 6402497. Verified the project signer and Wasm SHA-256 `0d98f3c28245d8e8bbb8dffcdad655011ae879cb3dcaa2bad173be3a1171c625`. The shipped lookup returned string absent, symbol present and bytes absent at ledger 6402501. |
| 5. Make source public | Closing · A, GitHub CLI | Re-check the acting GitHub identity and use `gh repo edit --visibility public`. Verify the repository and source anonymously. A source license is a separate owner decision. | Makes the source and repo history public. | Done. Published by `vicarious-stack` on 2026-12-23. Anonymous GitHub API and source read succeeded. [Public repository](https://github.com/vicarious-stack/stellar-type-cabinet). |
| 6. Fill the DoraHacks form | Closing · A, granted browser | Match the authorized live DoraHacks identity, then prepare the platform form using the repo draft, current public URL and proof. | Shares entry details with the organizer. | Copy-ready description and links prepared in the repo draft. Live form entry is blocked while the available DoraHacks browser is signed out. The entrant needs to sign in and identify the authorized profile. |
| 7. Submit the entry | Closing · C while owner holds filing | After separate release and identity verification, the owner controls the final Submit action and confirmation. | Finalizes an organizer-facing entry. | Held by owner. |

Proposed order is 1 → 2 → 3. The proof uses synthetic app data. Step 2.5 remains optional under the event rules. The repository is publicly readable. The owner holds the final Submit action. [Full Orbit requirements](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)

## 2026-12-23 final polish

Authorized by the owner for this pass: a project Testnet burner, an MIT license and publication.

| Gate | Outcome |
| --- | --- |
| Second Testnet burner for storage maintenance | Done. Alias `full-orbit-type-cabinet-ttl` in the OS credential store, public address `GCDSGNISDK5CSTINAHGX5H6SK35TJYTK7MUR4KWXOLS3ZAKXR2JU6KUF`, funded by Friendbot transaction `0a4ab88cb6292ba42c82846e6a2c693bf531476234ef593ea06d386ce7d74469`. The first burner was left untouched. |
| Extend the fixture's storage lifetime | Done. Instance, persistent entry and Wasm code were due to expire around 2026-12-30, shortly after the deadline. Extended to about ledger 9,513,500; hashes are in [testnet-proof.json](testnet-proof.json). |
| Source license | Done. MIT. |
