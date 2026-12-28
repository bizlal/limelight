# Limelight web port architecture

## Decision

Keep the Next.js Pages Router and existing server routes, then add feature-sliced TypeScript code behind thin page wrappers. The Vite app is the visual source, the current Flutter app is the web-appropriate behavior source, and reviewed protocol manifests/ABIs are the only chain source.

```text
pages route
  -> Limelight shell
     -> feature page
        -> same-origin /api/v1 adapter -> authenticated upstream
        -> protocol reader -> reviewed manifest and bounded RPC
        -> wallet write -> simulation -> provider-owned approval -> receipt
```

## Boundaries

- `src/core`: global providers and the two application shells.
- `src/features`: route-oriented domains. Components never import Firebase Admin, service credentials, raw Supabase clients, or freehand protocol addresses.
- `src/shared`: small visual, formatting, validation, and error primitives with no feature ownership.
- `src/server`: authentication, upstream allowlists, sanitized error handling, and server-only integration configuration.
- `pages/api/v1`: thin HTTP validation and method boundaries.
- `pages`: thin route parameter extraction and feature composition.

TanStack Query owns bounded remote state. The music player owns ephemeral playback state in a reducer/context. Tabs, forms, and modals keep local state. The port does not recreate the Vite-wide Redux store.

## Identity model

Limelight application identity and EVM wallet identity are separate:

- a Firebase bearer token is verified server-side;
- the UID and profile owner are derived from verified claims;
- an address is only associated after an explicit verified link;
- connecting a wallet never proves profile ownership;
- owner-keyed queries are cleared when identity generation changes.

Mutations never accept `uid`, owner profile ID, service-role credentials, or arbitrary upstream URLs from the browser.

## Music and sharing

Global publishing is idempotent and authenticated. Nearby publishing is a second explicit-consent operation and requires a complete coordinate pair; denial or failure still permits global sharing. Coordinates are not cached in browser persistence and are coarsened/handled at the server boundary.

Apple Music search is bounded and share-only. The share adapter validates the catalog identifier and asks the trusted edge function to refetch metadata. Discognizer handles unlinked artist navigation. Direct media is unavailable unless the authenticated capability endpoint says the web client may create, upload, commit, poll, and finalize it.

## Protocol writes

Addresses, chain ID, code hashes, deployment block, source slug, ABI version, and canonical/rehearsal status come from one reviewed snapshot. A public environment variable may disable a capability, but cannot independently make an unreviewed target safe.

Every enabled write follows:

```text
idle -> connect -> switch chain -> verify target -> quote
     -> approve if needed -> requote -> simulate -> sign
     -> submitted -> confirmed | reverted | confirmation unknown
     -> reconcile indexed state
```

Token math uses bigint base units. Approval is exact and targets the selected official curve only. A quote that succeeds on a paused market does not make the market tradeable. Genesis LMLT and artist-token curves remain separate asset pairs and release gates.

## CSS isolation

Tailwind is scoped with `important: '[data-limelight-shell]'` and preflight disabled. Legacy pages retain their current CSS while parity routes use the Vite colors, gradient, typography, glass surfaces, player geometry, and animations. Shared global selectors from Vite are rewritten under the shell marker.

## Release rule

Local compilation and screenshots do not prove a live backend, production deployment, wallet transaction, or mobile-device behavior. Transaction flags remain false until a reviewed manifest, active market, authorization boundary, audit/legal approval, and a separate deployment rehearsal are all current.
