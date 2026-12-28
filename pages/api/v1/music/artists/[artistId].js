import { createApiRoute } from '../../../../../src/server/http/route';
import { artistById } from '../../../../../src/server/repositories/catalog';

export default createApiRoute({
  methods: ['GET'],
  handler: async ({ req }) => ({
    body: await artistById(
      Array.isArray(req.query.artistId)
        ? req.query.artistId[0]
        : req.query.artistId
    ),
  }),
});
