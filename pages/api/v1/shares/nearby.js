import { createApiRoute } from '../../../../src/server/http/route';
import { exactObject } from '../../../../src/server/http/validation';
import { publishShareNearby } from '../../../../src/server/repositories/shares';

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } };

export default createApiRoute({
  methods: ['POST'],
  requireAuth: true,
  bodyLimit: 8 * 1024,
  handler: async ({ identity, body }) => {
    exactObject(body, {
      required: ['shareId', 'trackId', 'lat', 'lng', 'consent'],
    });
    return {
      body: {
        success: true,
        data: await publishShareNearby({
          identity,
          shareId: body.shareId,
          trackId: body.trackId,
          lat: body.lat,
          lng: body.lng,
          consent: body.consent,
        }),
      },
    };
  },
});
