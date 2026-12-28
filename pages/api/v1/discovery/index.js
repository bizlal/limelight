import { createApiRoute } from '../../../../src/server/http/route';
import { discovery } from '../../../../src/server/repositories/catalog';

export default createApiRoute({
  methods: ['GET'],
  handler: async () => ({ body: await discovery() }),
});
