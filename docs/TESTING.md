# Testing

Environment: Remix IDE, "Remix VM" (Osaka), compiler 0.8.34. Manual test cases, run on 29 November 2026. All 10 passed.

Accounts: **A** deploys (admin). **B** and **C** are two other Remix accounts.
**H** = `0x1111111111111111111111111111111111111111111111111111111111111111`

| # | Action (in order) | Expected | Result | Screenshot |
|---|---|---|---|---|
| 1 | A calls `setIssuer(B, true)` | `isIssuer(B)` is true | Pass | [1](screenshots/test01a-approve.jpg) [2](screenshots/test01b-isIssuer-true.jpg) |
| 2 | B calls `setIssuer(C, true)` | Reverts: `NotAdmin` | Pass | [1](screenshots/test02-NotAdmin.jpg) |
| 3 | C calls `issue(H)` | Reverts: `NotIssuer` | Pass | [1](screenshots/test03-NotIssuer.jpg) |
| 4 | B calls `issue(H)`, then `verify(H)` | status 1, issuer B | Pass | [1](screenshots/test04a-issue.jpg) [2](screenshots/test04b-verify-valid.jpg) |
| 5 | B calls `issue(H)` again | Reverts: `AlreadyIssued` | Pass | [1](screenshots/test05-AlreadyIssued.jpg) |
| 6 | B calls `issue` with 64 zeros after `0x` | Reverts: `EmptyHash` | Pass | [1](screenshots/test06-EmptyHash.jpg) |
| 7 | `verify` with `0x` followed by 64 `3`s | status 0 | Pass | [1](screenshots/test07-verify-notfound.jpg) |
| 8 | A calls `setIssuer(C, true)`, then C calls `revoke(H)` | Reverts: `NotFoundOrNotYours` | Pass | [1](screenshots/test08-NotFoundOrNotYours.jpg) |
| 9 | B calls `revoke(H)`, then `verify(H)` | status 2 | Pass | [1](screenshots/test10-revoke-and-AlreadyRevoked.jpg) [2](screenshots/test09-verify-revoked.jpg) |
| 10 | B calls `revoke(H)` again | Reverts: `AlreadyRevoked` | Pass | [1](screenshots/test10-revoke-and-AlreadyRevoked.jpg) |

Note for test 4: `issue(H)` succeeded (screenshot 1). The status 1 result (screenshot 2) is from a second hash, `0x22...22`, also issued by B. Test 7 therefore uses `0x33...33` as the unknown hash.

## Live website checks (Sepolia, 29 November 2026)

Verification was done on the website. Approving, issuing and revoking were done in Remix with MetaMask, because MetaMask flagged the website's address as unsafe when connecting a wallet.

| # | Action | Expected | Result | Screenshot |
|---|---|---|---|---|
| W1 | Approve own wallet in Remix, issue a sample file's hash, verify the file on the website | VALID | Pass | [view](screenshots/web-valid.jpg) |
| W2 | Verify an edited copy (never issued) on the website | NOT FOUND | Pass | [view](screenshots/web-edited-notfound.jpg) |
| W3 | Revoke the original in Remix, verify it on the website | REVOKED | Pass | [view](screenshots/web-revoked.jpg) |

The website's own wallet buttons were not tested against the live contract.
