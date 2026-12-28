import { createApiRoute } from '../../../../../src/server/http/route';
import { exactObject } from '../../../../../src/server/http/validation';
import { prepareAppleMusicShare } from '../../../../../src/server/repositories/appleMusic';

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } };

export default createApiRoute({
  methods: ['POST'],
  requireAuth: true,
  bodyLimit: 8 * 1024,
  handler: async ({ identity, body }) => {
    exactObject(body, { required: ['songId'] });
    return {
      body: {
        success: true,
        data: await prepareAppleMusicShare({ identity, songId: body.songId }),
      },
    };
  },
});
