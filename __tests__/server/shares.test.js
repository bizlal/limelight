/* eslint-env jest */

jest.mock('../../src/server/supabase/http', () => ({
  invokeRpc: jest.fn(),
}));

const { invokeRpc } = require('../../src/server/supabase/http');
const {
  ensureTrackShared,
  publishShareNearby,
} = require('../../src/server/repositories/shares');

const identity = { uid: 'firebase-user', token: 'verified-token' };
const trackId = 'f4200000-0000-4000-8000-000000000005';
const shareId = 'a4200000-0000-4000-8000-000000000006';
const confirmation = {
  id: shareId,
  uid: identity.uid,
  track_id: trackId,
  caption: null,
  share_count: 1,
  first_shared_at: '2026-08-29T12:00:00.000Z',
  last_shared_at: '2026-08-29T12:00:00.000Z',
};

describe('share repository', () => {
  beforeEach(() => invokeRpc.mockReset());

  test('derives the owner from verified identity and never forwards a uid', async () => {
    invokeRpc.mockResolvedValue(confirmation);
    const result = await ensureTrackShared({ identity, trackId });
    expect(result.uid).toBe(identity.uid);
    expect(invokeRpc).toHaveBeenCalledWith(
      'ensure_uploaded_track_shared',
      { p_track_id: trackId, p_caption: null },
      { identity }
    );
    expect(invokeRpc.mock.calls[0][1]).not.toHaveProperty('uid');
  });

  test('fails closed when upstream owner evidence differs', async () => {
    invokeRpc.mockResolvedValue({ ...confirmation, uid: 'someone-else' });
    await expect(
      ensureTrackShared({ identity, trackId })
    ).rejects.toMatchObject({
      code: 'invalid_contract',
      status: 503,
    });
  });

  test('requires explicit Nearby consent before forwarding coordinates', async () => {
    await expect(
      publishShareNearby({
        identity,
        shareId,
        trackId,
        lat: 43.65,
        lng: -79.38,
        consent: false,
      })
    ).rejects.toMatchObject({ code: 'consent_required' });
    expect(invokeRpc).not.toHaveBeenCalled();
  });
});
