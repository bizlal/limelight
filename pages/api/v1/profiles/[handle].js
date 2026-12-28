import { createApiRoute } from '../../../../src/server/http/route';
import { profileByHandle } from '../../../../src/server/repositories/profiles';

export default createApiRoute({
  methods: ['GET'],
  handler: async ({ req }) => ({
    body: await profileByHandle(
      Array.isArray(req.query.handle) ? req.query.handle[0] : req.query.handle
    ),
  }),
});
