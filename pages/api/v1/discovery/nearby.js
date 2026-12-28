import { createApiRoute } from '../../../../src/server/http/route';
import { exactObject } from '../../../../src/server/http/validation';
import { nearbyDiscovery } from '../../../../src/server/repositories/catalog';

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } };

export default createApiRoute({
  methods: ['POST'],
  requireAuth: true,
  bodyLimit: 8 * 1024,
  handler: async ({ identity, body }) => {
    exactObject(body, { required: ['lat', 'lng', 'radiusKm'] });
    return {
      body: {
        success: true,
        data: await nearbyDiscovery({
          identity,
          lat: body.lat,
          lng: body.lng,
          radiusKm: body.radiusKm,
        }),
      },
    };
  },
});
