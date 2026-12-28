# Vite-to-Next parity ledger

This ledger freezes the visual source and records the runtime disposition of every mounted route. It prevents the port from quietly presenting Vite fixtures, stale contract addresses, or private app data as live behavior.

## Frozen sources

- Vite visual source: `bizlal/lmlt-vite` at `b2dd725b096f212e413ea72a9d38a04b88022a91`
- Next target baseline: `bizlal/limelight` at `dd166e35df060ef15c9a36bacd76f10129125f09`
- App behavior source: the current Limelight Flutter checkout; this is a behavioral reference, not code copied into the browser.
- Protocol read source: ABI package `limelight-v1` and the noncanonical Base Sepolia rehearsal `base-sepolia-limelight-v1-f2`.

## Route dispositions

| Vite route | Next route | Visual disposition | Runtime disposition |
| --- | --- | --- | --- |
| `/` | `/` | Exact shell, gradient, greeting and discovery hierarchy | Cursor-ready discovery adapter; truthful preview/empty state when unconfigured |
| `/top-artists` | `/top-artists` | Ported artist-card presentation | Public catalog adapter |
| `/top-charts` | `/top-charts` | Ported chart hierarchy | No fabricated rankings; adapter or explicit unavailable state |
| `/around-you` | `/around-you` | Ported nearby presentation | Explicit location consent; denial affects Nearby only |
| `/artists/:id` | `/artists/[id]` | Ported artist detail hierarchy | Public artist/catalog projection |
| `/songs/:trackId` | `/songs/[trackId]` | Completed Vite stub in the same visual system | Public track detail and bounded player |
| `/search/:term` | `/search/[searchTerm]` | Ported search layout | Limelight results with Discognizer fallback; no embedded provider keys |
| `/liked-songs` | `/liked-songs` | Ported owner library presentation | Owner-only; private when identity is absent or mismatched |
| `/artists/create` | `/artists/create` | Ported artist onboarding presentation | Market launch remains disabled until server authorization and reviewed release |
| `/artists/token/:address` | `/artists/token/[address]` | Ported market detail presentation | Verified rehearsal reads; fail-closed write state machine |
| `/profile/:walletAddress` | `/profile/[handle]` | Vite profile is the fixed design contract | Canonical public handle plus explicit owner/private projection |
| `/upload-track` | `/upload-track` | Ported upload/share presentation | Direct-media capability and authenticated share APIs; no raw Firebase Storage write |
| `/library` | `/library` | Ported library presentation | Owner-only; no dummy playlists represented as real |
| `/vesting` | `/vesting` | Ported vesting cards | Read/claim surface only; no unrestricted administrator controls |
| `/create-profile` | `/create-profile` | Ported edit-profile composition | Authenticated owner-derived creation/update |

Compatibility routes: `/discover` redirects to `/`; `/playlist` to `/library`; `/new-release` to `/upload-track`; `/token` to `/protocol/genesis`; `/user/:username` to `/profile/:username`.

## Fixed profile contract

The Vite profile remains the styling authority at desktop, tablet, and mobile widths:

- black frosted cover card, 56/72-height hero, bottom gradient;
- overlapping circular avatar and role/verification badges;
- name, description, handle, website and joined date;
- separate four-column stats card and owner notification card;
- Edit/Follow, notification, overflow and social controls;
- tabs in this order: Wall, Vesting, Releases, Collectibles, Repost, Likes;
- the same cover/avatar composition while editing.

Responsive fixes are permitted where the Vite original clips: tabs scroll horizontally, action rows wrap, vesting cards become one column, and all controls retain a 44px target. At 200% text, content must remain reachable without horizontal page scrolling.

Privacy is not a visual exception. Public visitors never receive private Library, Likes, listening history, undisclosed wallet balances, or owner-only composer payloads. The corresponding profile tab may remain visible to preserve the composition, but its content is an explicit private state.

## Protocol disposition

- Legacy Vite Thirdweb/Ethers hooks, prototype addresses, global bonding contract, ETH purchase path, and fabricated swap rates are not shipped.
- New protocol code uses Wagmi v2 and Viem with bigint amounts, exact allowances, fresh quotes, slippage floors, bounded deadlines, simulation, receipt decoding, and reconciliation.
- Base Sepolia `f2` is a noncanonical rehearsal. Its three known markets are currently Graduated, AllPaused, and Cancelled, so none is buyable.
- The USDC-to-LMLT Genesis curve has reviewed source but no exported release ABI or deployment. Its UI is present and truthful, while approval and purchase remain unavailable.
- Artist trading, LMLT Genesis trading, market launch, and graduation each have an independent flag and default to disabled.

## Removed/quarantined behavior

- IP geolocation and checked-in API credentials;
- direct client writes to Firestore/Storage for published music;
- client-supplied Firebase UID or profile ownership;
- editable verification/capability flags;
- mixed Thirdweb v4/v5 providers and historical contract addresses;
- dummy chart, library, token, balance, and stream values presented as live;
- broad wallet receipt, credential, authorization, or coordinate logging.

## Acceptance matrix

- Routes: all rows above render loading, live, empty, and error states without losing shell geometry.
- Profile: screenshots at 1440px, 768px, and 390px; keyboard traversal; 200% text.
- Player: desktop dock and mobile compact/expanded states; one active audio element; cleanup on route and track changes.
- Sharing: forged UID rejected; global share idempotent; Nearby requires explicit consent and complete coordinates.
- Protocol: wrong chain, disabled release, unknown market, nonofficial curve, bad graph/code, paused status, stale quote, insufficient allowance, rejected signature, reverted receipt, and unknown confirmation all remain distinct states.
- Repository: typecheck, lint, focused tests, production build, and `git diff --check` are recorded separately from deployment or device proof.
