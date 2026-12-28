/* eslint-env jest */

const {
  coordinate,
  exactObject,
  handle,
  optionalCaption,
  uuid,
} = require('../../src/server/http/validation');

describe('server boundary validation', () => {
  test('accepts canonical UUIDs and rejects URL-shaped identifiers', () => {
    expect(uuid('f4200000-0000-4000-8000-000000000005')).toBe(
      'f4200000-0000-4000-8000-000000000005'
    );
    expect(() => uuid('https://open.spotify.com/track/example')).toThrow();
  });

  test('requires finite in-range coordinates', () => {
    expect(coordinate(43.65, 'latitude', -90, 90)).toBe(43.65);
    expect(() => coordinate(Infinity, 'latitude', -90, 90)).toThrow();
    expect(() => coordinate(91, 'latitude', -90, 90)).toThrow();
  });

  test('normalizes handles and bounded captions', () => {
    expect(handle('@Lime.Light')).toBe('lime.light');
    expect(optionalCaption('  a second chance  ')).toBe('a second chance');
    expect(() => optionalCaption('bad\u0000caption')).toThrow();
  });

  test('rejects caller-selected fields outside an endpoint contract', () => {
    expect(
      exactObject({ trackId: 'track' }, { required: ['trackId'] })
    ).toEqual({ trackId: 'track' });
    expect(() =>
      exactObject(
        { trackId: 'track', ownerUid: 'caller-selected' },
        { required: ['trackId'] }
      )
    ).toThrow();
  });
});
