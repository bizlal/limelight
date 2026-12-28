import { directMediaAction } from '../../../../src/server/direct-media/contract';
import { createApiRoute } from '../../../../src/server/http/route';

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } };

export default createApiRoute({
  methods: ['POST'],
  requireAuth: true,
  bodyLimit: 16 * 1024,
  handler: async ({ identity, body }) => ({
    body: {
      success: true,
      data: await directMediaAction({ identity, body }),
    },
  }),
});
