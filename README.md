# Limelight web

The Next.js web client for Limelight music discovery, public artist profiles, authenticated music sharing, playback, and reviewed protocol surfaces.

The interface is a maintainable port of the archived `bizlal/lmlt-vite` experience. Its behavior follows the current Limelight app where web support is appropriate: free-scrolling discovery, explicit Nearby consent, owner-scoped profiles and libraries, idempotent sharing, bounded playback, and fail-closed direct media. Historical Vite credentials, prototype contracts, fake metrics, and mixed Thirdweb integrations are not part of the runtime.

## Local development

Requirements:

- Node.js 20 or newer
- npm
- a copy of `.env.example` as `.env.local` for the integrations you want to exercise

```bash
npm install --legacy-peer-deps
npm run dev
```

The public UI and explicit unavailable states render without identity or protocol write credentials. Authenticated music mutations require Firebase configuration and a signed-in user. Protocol transaction categories remain disabled unless their independent reviewed-release gates are configured.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

These commands prove the local source/build only. They do not prove a deployed backend, production protocol release, completed wallet transaction, or physical-device behavior.

## Structure

```text
pages/                 thin Pages Router and API entry points
src/core/              global providers and Limelight/legacy shells
src/features/          discovery, catalog, playback, profiles, sharing, and protocol
src/server/            verified identity and allowlisted upstream integrations
src/shared/            reusable UI, validation, formatting, and error primitives
docs/                  architecture and Vite parity ledger
```

Remote state belongs in TanStack Query repositories. The player keeps ephemeral state in its own context. Page components do not import service credentials, arbitrary RPC URLs, or freehand contract addresses.

See [the architecture decision](docs/architecture/limelight-web-port.md) and [the route/parity ledger](docs/vite-port-parity.md) before changing a ported surface.

## Identity and privacy

Application identity and wallet identity are separate. API mutations derive the Firebase UID server-side from a verified bearer token. A connected wallet does not prove profile ownership. Public profile responses omit private library, Likes, listening history, undisclosed balances, and owner-only actions.

Nearby is a distinct explicit-consent action. Losing or declining location access does not prevent a global music share.

## Protocol status

The web client can describe the full protocol and read a reviewed deployment snapshot. New writes use Wagmi v2 and Viem with bigint units, exact approvals, fresh quotes, slippage bounds, deadlines, simulation, receipts, and reconciliation.

The configured Base Sepolia `limelight-v1-f2` deployment is a noncanonical rehearsal. Its known markets are not currently tradeable. The USDC-to-LMLT Genesis curve is not deployed in a reviewed release, so its purchase controls remain unavailable. Artist trading, Genesis trading, market launch, and graduation all default to off.

## Git and releases

Do not commit generated credentials or `.env.local`. A code build is not authorization to enable trading or deploy the app. Protocol write flags require a reviewed manifest, verified contract graph/code, an active market, and the project’s separate security/legal/release approvals.
