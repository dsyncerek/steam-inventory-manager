import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { mockFetchResponse } from '../../test/mocks';
import { STEAM_OPENID_ENDPOINT, SteamOpenIdService } from './steam-openid.service';

const RETURN_TO = 'https://app.example.com/api/auth/steam/callback';
const STEAM_ID = '76561198000000001';
const CLAIMED_ID = `https://steamcommunity.com/openid/id/${STEAM_ID}`;

function assertion(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'id_res',
    'openid.op_endpoint': STEAM_OPENID_ENDPOINT,
    'openid.claimed_id': CLAIMED_ID,
    'openid.identity': CLAIMED_ID,
    'openid.return_to': RETURN_TO,
    'openid.response_nonce': '2026-11-30T12:00:00Zabc',
    'openid.assoc_handle': '1234567890',
    'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
    'openid.sig': 'signature',
    ...overrides,
  };
}

describe('SteamOpenIdService', () => {
  const service = new SteamOpenIdService();
  let fetchMock: MockInstance<typeof fetch>;

  beforeEach(() => {
    fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(mockFetchResponse('ns:http://specs.openid.net/auth/2.0\nis_valid:true\n'));
  });

  it('builds a checkid_setup URL', () => {
    const url = new URL(service.buildLoginUrl(RETURN_TO, 'https://app.example.com'));

    expect(url.origin + url.pathname).toBe(STEAM_OPENID_ENDPOINT);
    expect(url.searchParams.get('openid.mode')).toBe('checkid_setup');
    expect(url.searchParams.get('openid.return_to')).toBe(RETURN_TO);
    expect(url.searchParams.get('openid.realm')).toBe('https://app.example.com');
  });

  it('verifies the assertion with Steam and returns the SteamID64', async () => {
    await expect(service.verify(assertion(), RETURN_TO)).resolves.toBe(STEAM_ID);

    const [url, init] = fetchMock.mock.calls[0];
    const body = init?.body as URLSearchParams;
    expect(url).toBe(STEAM_OPENID_ENDPOINT);
    expect(init?.method).toBe('POST');
    expect(body.get('openid.mode')).toBe('check_authentication');
    expect(body.get('openid.sig')).toBe('signature');
  });

  it.each([
    ['a different return_to', { 'openid.return_to': 'https://evil.example.com/callback' }],
    ['a different OP endpoint', { 'openid.op_endpoint': 'https://evil.example.com/openid/login' }],
    [
      'a non-Steam claimed id',
      { 'openid.claimed_id': 'https://evil.example.com/id/1', 'openid.identity': 'https://evil.example.com/id/1' },
    ],
    [
      'an identity different from the claimed id',
      { 'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000002' },
    ],
    ['unsigned return_to', { 'openid.signed': 'op_endpoint,claimed_id,identity,response_nonce' }],
    ['a cancelled login', { 'openid.mode': 'cancel' }],
  ])('rejects %s without calling Steam', async (_case, overrides) => {
    await expect(service.verify(assertion(overrides), RETURN_TO)).rejects.toThrow(UnauthorizedException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects assertions that Steam does not confirm', async () => {
    fetchMock.mockResolvedValueOnce(mockFetchResponse('ns:http://specs.openid.net/auth/2.0\nis_valid:false\n'));
    await expect(service.verify(assertion(), RETURN_TO)).rejects.toThrow(UnauthorizedException);

    fetchMock.mockResolvedValueOnce(mockFetchResponse('is_valid:true', { status: 500 }));
    await expect(service.verify(assertion(), RETURN_TO)).rejects.toThrow(UnauthorizedException);
  });

  it('ignores non-string query values', async () => {
    await expect(service.verify({ ...assertion(), 'openid.mode': ['id_res', 'id_res'] }, RETURN_TO)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
