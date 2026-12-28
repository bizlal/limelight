/* eslint-env jest */

jest.mock('../../src/server/supabase/http', () => ({
  invokeRpc: jest.fn(),
  readResource: jest.fn(),
}));

const { invokeRpc } = require('../../src/server/supabase/http');
const { nearbyDiscovery, ownerSegment } = (() => {
  const catalog = require('../../src/server/repositories/catalog');
  const media = require('../../src/server/direct-media/contract');
  return { ...catalog, ownerSegment: media.ownerSegment };
})();

describe('Nearby discovery repository', () => {
  const identity = { uid: 'firebase-user', token: 'verified-token' };
  const trackId = 'f4200000-0000-4000-8000-000000000005';
  const artistId = 'a4200000-0000-4000-8000-000000000006';

  beforeEach(() => {
    invokeRpc.mockReset();
    process.env.SUPABASE_URL = 'https://project-ref.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_' + 'a'.repeat(30);
  });

  function nearbyRow(distanceKm = 1.2) {
    return {
      item: {
        track_id: trackId,
        track_title: 'Test Track',
        artist_profile_id: artistId,
        artist_username: 'artist',
        artist_display: 'Artist',
        audio_url:
          `https://project-ref.supabase.co/storage/v1/object/public/share-audio/` +
          `${ownerSegment(identity.uid)}/${trackId}/normalized.m4a`,
        is_explicit: false,
      },
      quality_score: 1,
      ranked_at: '2026-08-29T12:00:00.000Z',
      distance_km: distanceKm,
    };
  }

  test('calls only the authenticated radius RPC and returns coarse distance', async () => {
    invokeRpc.mockResolvedValue([nearbyRow()]);
    const result = await nearbyDiscovery({
      identity,
      lat: 43.65,
      lng: -79.38,
      radiusKm: 25,
    });

    expect(result.tracks[0]).toMatchObject({
      id: trackId,
      distanceKm: 1.2,
    });
    expect(invokeRpc).toHaveBeenCalledWith(
      'discovery_nearby_feed_page',
      expect.objectContaining({
        p_mode: 'nearby',
        p_radius_km: 25,
        p_lat: 43.65,
        p_lng: -79.38,
        p_allow_legacy_s3: false,
        p_allow_explicit: false,
      }),
      { identity }
    );
    expect(invokeRpc.mock.calls[0][1]).not.toHaveProperty('p_owner_uid');
  });

  test('fails closed on distance evidence below the privacy floor', async () => {
    invokeRpc.mockResolvedValue([nearbyRow(0.1)]);
    await expect(
      nearbyDiscovery({
        identity,
        lat: 43.65,
        lng: -79.38,
        radiusKm: 25,
      })
    ).rejects.toMatchObject({ code: 'invalid_contract', status: 503 });
  });
});
