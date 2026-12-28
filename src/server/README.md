# Limelight web server boundaries

The web client talks only to `/api/v1/**`. These routes validate input, verify
Firebase identity where required, and then call a fixed Supabase resource, RPC,
or Edge Function. They never accept a caller-selected UID, owner, bucket, or
upstream URL.

## Configuration

- Firebase Admin: `FIREBASE_SERVICE_ACCOUNT_KEY` (JSON), the split
  `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`
  values, or explicitly enabled application-default credentials.
- Limelight Supabase: `LIMELIGHT_SUPABASE_URL` (or `SUPABASE_URL`) and a
  publishable/anon key. Secret and service-role keys are rejected here.
- Apple catalog: `APPLE_MUSIC_CATALOG_SUPABASE_URL` and
  `APPLE_MUSIC_CATALOG_PUBLISHABLE_KEY`.

Missing or unsafe configuration returns `503 not_configured`; it never returns
sample data or reports a mutation as successful.

## Routes

- Public reads: `GET /api/v1/discovery`, `/api/v1/music/search`,
  `/api/v1/music/tracks/:id`, `/api/v1/music/artists/:id`, and
  `/api/v1/profiles/:handle`.
- Authenticated Nearby read: `POST /api/v1/discovery/nearby` with a complete
  `{lat, lng, radiusKm}`. It calls only `discovery_nearby_feed_page`; there is no
  location-free fallback.
- Authenticated sharing: `POST /api/v1/shares/tracks` is the idempotent global
  share operation. `POST /api/v1/shares/nearby` is separate and requires
  `consent: true` plus a complete coordinate pair.
- Authenticated Apple share preparation: `POST /api/v1/music/apple/share`.
- Authenticated direct media: `POST /api/v1/direct-media` with one of the fixed
  v1 actions: capabilities, create, commit, status, finalize, or discard.

Direct-media `create` returns a server-constructed signed Supabase Storage URL
bound to the verified owner and fixed private ingress bucket. The browser sends
multipart bytes to that URL without Firebase or Supabase credentials, then
calls commit/status/finalize through the authenticated API. Status requests
repeat the media kind and source SHA-256 so ready assets can be checked against
the original client evidence.
