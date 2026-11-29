# CertProof

Tamper-evident certificate verification on an Ethereum test network.

## Problem statement
Certificates are easy to edit, confirming them with the issuer is slow, and a private database depends on one operator.

## Proposed solution
An approved institution records the SHA-256 hash of a certificate file on-chain. Anyone can hash the file they received and check whether it is valid, revoked or not found. The document itself is never uploaded.

## Why blockchain
Records can change only through the contract's rules, every change is public, and anyone can verify. It does **not** prove a certificate was truthful when issued; the issuer must still be trusted.

## Technical implementation
- Language: Solidity `^0.8.20`
- Contract: `contracts/CertificateRegistry.sol`
- Frontend: HTML, CSS, JavaScript and ethers.js 6.7.0, hosted as a static site
- Tools: Remix, MetaMask, Vercel

| Function | Caller | Purpose |
|---|---|---|
| `setIssuer(address, bool)` | Admin | Approve or remove an issuer |
| `issue(bytes32)` | Approved issuer | Record a certificate hash |
| `revoke(bytes32)` | Original issuer, still approved | Mark it revoked |
| `verify(bytes32)` | Anyone | Return status (0 not found, 1 valid, 2 revoked), issuer, time |

## Deployment details
- Network: Ethereum Sepolia testnet (chain ID 11155111)
- Contract address: `0x564d17306AaDC15ee5D39bDFe1970ec872849c4c`
- Block explorer: [verified contract on Blockscout](https://eth-sepolia.blockscout.com/address/0x564d17306AaDC15ee5D39bDFe1970ec872849c4c?tab=contract) (source also verified on Sourcify)
- Live website (verification): https://certproof-frontend.vercel.app

## How to run
1. In Remix, compile and deploy the contract.
2. Put the address in `frontend/config.js` (already set for the deployment above).
3. Deploy to Vercel with **Root Directory** = `frontend`, framework preset **Other**, no build command.

To run locally: `python -m http.server 8000 --directory frontend`, then open `http://localhost:8000`.

## Using the app
- **Verify:** choose a file on the website and click **Verify certificate**. No wallet is needed.
- **Approve, issue, revoke:** use Remix with MetaMask on Sepolia and the deployed contract.
- **Known issue:** MetaMask flags the website's address as unsafe when connecting a wallet. Do not connect through that warning. The website's wallet actions have not been tested live.

## Testing
All 10 manual contract test cases passed in the Remix VM on 29 November 2026. The live website checks (valid, edited file, revoked) also passed. See [docs/TESTING.md](docs/TESTING.md) for results and screenshots.

## Security considerations
- Role checks on every state change; empty and duplicate hashes rejected.
- No payable functions or external calls.
- Limits: a single admin key; a removed issuer cannot revoke its earlier records and they stay valid; a guessable document could be matched to its hash (include a random ID); not audited.

## AI Usage & Acknowledgement
- Tool: Claude
- Used for: suggesting the project, contract code, website code, test case design, documentation, presentation, guidance during testing, deployment and troubleshooting, and writing up the test results
- Primarily AI-generated: the contract, the frontend, the testing guide, this README and the first draft of the slides
- My contributions: compiling and testing in Remix, recording the test results with screenshots, creating a test wallet, connecting MetaMask with Remix, deploying the contract, uploading to GitHub, publishing on Vercel and testing the live website
- My changes to the AI output: provided my contract address, deployment links and test results; no changes to the contract logic

## Future scope
QR codes linking to verification, batch issuing with a Merkle root, multi-signature admin, a Layer 2 network, and zero-knowledge proofs for selective disclosure.
