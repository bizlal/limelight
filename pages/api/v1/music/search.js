import { createApiRoute } from '../../../../src/server/http/route';
import { searchAppleMusic } from '../../../../src/server/repositories/appleMusic';

export default createApiRoute({
  methods: ['GET'],
  handler: async ({ req }) => ({
    body: await searchAppleMusic({
      term: req.query.q,
      type: Array.isArray(req.query.type) ? req.query.type[0] : req.query.type,
    }),
  }),
});
