import { createApiRoute } from '../../../../src/server/http/route';
import { exactObject } from '../../../../src/server/http/validation';
import { ensureTrackShared } from '../../../../src/server/repositories/shares';

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } };

export default createApiRoute({
  methods: ['POST'],
  requireAuth: true,
  bodyLimit: 8 * 1024,
  handler: async ({ identity, body }) => {
    exactObject(body, { required: ['trackId'], optional: ['caption'] });
    return {
      body: {
        success: true,
        data: await ensureTrackShared({
          identity,
          trackId: body.trackId,
          caption: body.caption,
        }),
      },
    };
  },
});
