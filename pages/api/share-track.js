import { createApiRoute } from '../../src/server/http/route';
import { exactObject } from '../../src/server/http/validation';
import { ensureTrackShared } from '../../src/server/repositories/shares';

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } };

// Compatibility boundary for older web builds. Client-supplied `uid` is
// deliberately ignored; authorization always comes from the verified Firebase
// bearer token. Spotify URLs cannot identify a canonical Limelight track and
// therefore fail validation instead of mutating a different legacy data store.
export default createApiRoute({
  methods: ['POST'],
  requireAuth: true,
  bodyLimit: 8 * 1024,
  handler: async ({ identity, body }) => {
    exactObject(body, {
      optional: ['trackId', 'track_id', 'url', 'caption', 'uid'],
    });
    return {
      headers: {
        Deprecation: 'true',
        Link: '</api/v1/shares/tracks>; rel="successor-version"',
      },
      body: {
        success: true,
        data: await ensureTrackShared({
          identity,
          trackId: body.trackId || body.track_id || body.url,
          caption: body.caption,
        }),
      },
    };
  },
});
