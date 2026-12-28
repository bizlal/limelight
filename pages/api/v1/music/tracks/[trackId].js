import { createApiRoute } from '../../../../../src/server/http/route';
import { trackById } from '../../../../../src/server/repositories/catalog';

export default createApiRoute({
  methods: ['GET'],
  handler: async ({ req }) => ({
    body: await trackById(
      Array.isArray(req.query.trackId)
        ? req.query.trackId[0]
        : req.query.trackId
    ),
  }),
});
