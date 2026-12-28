/* eslint-env jest */

const {
  validateBaseUrl,
  validatePublishableKey,
} = require('../../src/server/supabase/config');

describe('Supabase server configuration', () => {
  test('accepts only fixed hosted Supabase origins in production', () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(validateBaseUrl('https://example.supabase.co', 'Data')).toBe(
        'https://example.supabase.co'
      );
      expect(() =>
        validateBaseUrl('https://attacker.invalid', 'Data')
      ).toThrow();
      expect(() =>
        validateBaseUrl('https://example.supabase.co/functions/v1', 'Data')
      ).toThrow();
    } finally {
      process.env.NODE_ENV = previous;
    }
  });

  test('rejects secret and service-role keys', () => {
    expect(() =>
      validatePublishableKey('sb_secret_' + 'a'.repeat(30), 'Data')
    ).toThrow();
    const serviceRole = [
      Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url'),
      Buffer.from(JSON.stringify({ role: 'service_role' })).toString(
        'base64url'
      ),
      'signature',
    ].join('.');
    expect(() => validatePublishableKey(serviceRole, 'Data')).toThrow();
    expect(
      validatePublishableKey('sb_publishable_' + 'a'.repeat(30), 'Data')
    ).toContain('sb_publishable_');
  });
});
