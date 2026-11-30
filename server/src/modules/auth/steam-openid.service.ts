import { Injectable, UnauthorizedException } from '@nestjs/common';

export const STEAM_OPENID_ENDPOINT = 'https://steamcommunity.com/openid/login';

const OPENID_NS = 'http://specs.openid.net/auth/2.0';
const IDENTIFIER_SELECT = 'http://specs.openid.net/auth/2.0/identifier_select';
const CLAIMED_ID_PATTERN = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/;
const REQUIRED_SIGNED_FIELDS = ['op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce'];

@Injectable()
export class SteamOpenIdService {
  buildLoginUrl(returnTo: string, realm: string): string {
    const params = new URLSearchParams({
      'openid.ns': OPENID_NS,
      'openid.mode': 'checkid_setup',
      'openid.return_to': returnTo,
      'openid.realm': realm,
      'openid.identity': IDENTIFIER_SELECT,
      'openid.claimed_id': IDENTIFIER_SELECT,
    });

    return `${STEAM_OPENID_ENDPOINT}?${params.toString()}`;
  }

  async verify(params: Record<string, unknown>, expectedReturnTo: string): Promise<string> {
    const fields = Object.fromEntries(
      Object.entries(params).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    );

    const signed = (fields['openid.signed'] ?? '').split(',');
    const steamId = CLAIMED_ID_PATTERN.exec(fields['openid.claimed_id'] ?? '')?.[1];

    const isWellFormed =
      fields['openid.ns'] === OPENID_NS &&
      fields['openid.mode'] === 'id_res' &&
      fields['openid.op_endpoint'] === STEAM_OPENID_ENDPOINT &&
      fields['openid.return_to'] === expectedReturnTo &&
      fields['openid.identity'] === fields['openid.claimed_id'] &&
      REQUIRED_SIGNED_FIELDS.every(field => signed.includes(field)) &&
      steamId !== undefined;

    if (!isWellFormed) {
      throw new UnauthorizedException('Invalid Steam OpenID response');
    }

    const response = await fetch(STEAM_OPENID_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...fields, 'openid.mode': 'check_authentication' }),
    });

    if (!response.ok || !/^is_valid\s*:\s*true$/m.test(await response.text())) {
      throw new UnauthorizedException('Steam OpenID assertion could not be verified');
    }

    return steamId;
  }
}
