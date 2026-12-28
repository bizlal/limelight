/* eslint-env jest */

jest.mock('../../src/server/supabase/http', () => ({
  invokeFunction: jest.fn(),
}));

const {
  directMediaAction,
  normalizeRequest,
  ownerSegment,
} = require('../../src/server/direct-media/contract');
const { invokeFunction } = require('../../src/server/supabase/http');

describe('direct-media request contract', () => {
  const operationId = 'operation-1';
  const sourceSha256 = 'a'.repeat(64);

  beforeEach(() => {
    invokeFunction.mockReset();
    process.env.SUPABASE_URL = 'https://project-ref.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_' + 'a'.repeat(30);
  });

  test('allows only the fixed v1 create operation fields', () => {
    const normalized = normalizeRequest({
      action: 'create',
      operationId,
      kind: 'audio',
      fileName: 'song.m4a',
      sizeBytes: 1024,
      sourceSha256,
    });
    expect(normalized.request).toEqual({
      contract_version: 1,
      action: 'create',
      operation_id: operationId,
      kind: 'audio',
      file_name: 'song.m4a',
      size_bytes: 1024,
      source_sha256: sourceSha256,
    });
    expect(normalized.request).not.toHaveProperty('owner_uid');
  });

  test('rejects endpoint and owner overrides', () => {
    expect(() =>
      normalizeRequest({
        action: 'create',
        operationId,
        kind: 'audio',
        fileName: 'song.m4a',
        sizeBytes: 1024,
        sourceSha256,
        ownerUid: 'attacker-selected',
      })
    ).toThrow();
    expect(() =>
      normalizeRequest({ action: 'https://attacker.invalid/function' })
    ).toThrow();
  });

  test('uses the same deterministic owner segment shape as direct-media-v1', () => {
    expect(ownerSegment('firebase-user')).toMatch(/^h\.[a-f0-9]{64}$/);
    expect(ownerSegment('firebase-user')).toBe(ownerSegment('firebase-user'));
    expect(ownerSegment('other-user')).not.toBe(ownerSegment('firebase-user'));
  });

  test('constructs one owner-bound signed ingress URL from a valid ticket', async () => {
    const identity = { uid: 'firebase-user', token: 'verified-token' };
    const uploadId = 'f4200000-0000-4000-8000-000000000005';
    invokeFunction.mockResolvedValue({
      contract_version: 1,
      request_id: 'a4200000-0000-4000-8000-000000000006',
      data: {
        upload_id: uploadId,
        owner_uid: identity.uid,
        ingress_bucket: 'direct-media-ingress-v1',
        storage_path: `${ownerSegment(identity.uid)}/${uploadId}/source.m4a`,
        upload_token: 'signed-upload-token',
        expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
      },
    });

    const result = await directMediaAction({
      identity,
      body: {
        action: 'create',
        operationId,
        kind: 'audio',
        fileName: 'song.m4a',
        sizeBytes: 1024,
        sourceSha256,
      },
    });

    expect(result.uploadUrl).toMatch(
      /^https:\/\/project-ref\.supabase\.co\/storage\/v1\/object\/upload\/sign\/direct-media-ingress-v1\//
    );
    expect(result).toMatchObject({
      operationId,
      uploadId,
      kind: 'audio',
      sourceSha256,
      sizeBytes: 1024,
    });
    expect(invokeFunction).toHaveBeenCalledWith(
      'direct-media-v1',
      expect.not.objectContaining({ owner_uid: expect.anything() }),
      { identity }
    );
  });

  test('fails closed when a create ticket names another owner', async () => {
    const identity = { uid: 'firebase-user', token: 'verified-token' };
    const uploadId = 'f4200000-0000-4000-8000-000000000005';
    invokeFunction.mockResolvedValue({
      contract_version: 1,
      request_id: 'a4200000-0000-4000-8000-000000000006',
      data: {
        upload_id: uploadId,
        owner_uid: 'other-user',
        ingress_bucket: 'direct-media-ingress-v1',
        storage_path: `${ownerSegment('other-user')}/${uploadId}/source.m4a`,
        upload_token: 'signed-upload-token',
        expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
      },
    });

    await expect(
      directMediaAction({
        identity,
        body: {
          action: 'create',
          operationId,
          kind: 'audio',
          fileName: 'song.m4a',
          sizeBytes: 1024,
          sourceSha256,
        },
      })
    ).rejects.toMatchObject({ code: 'invalid_contract', status: 503 });
  });
});
