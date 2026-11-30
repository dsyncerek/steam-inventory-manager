import { HttpErrorResponse } from '@angular/common/http';
import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { makeBot, makeSummary } from '../../test/fixtures';
import { errorMessage } from '../core/notifier';
import { summarizeBots } from '../features/bots/summary';
import { gameIconUrl, gameName, steamIconUrl, steamMarketUrl, steamProfileUrl } from './steam';
import { controlError, steamIdValidator, tradeLinkValidator } from './validators';

describe('steam helpers', () => {
  it('encodes market item names', () => {
    expect(steamMarketUrl({ appId: 730, name: '★ Karambit | Doppler (Factory New)' })).toBe(
      'https://steamcommunity.com/market/listings/730/%E2%98%85%20Karambit%20%7C%20Doppler%20(Factory%20New)',
    );
  });

  it('builds profile and icon URLs over HTTPS', () => {
    expect(steamProfileUrl('76561198000000001')).toBe('https://steamcommunity.com/profiles/76561198000000001');
    expect(steamIconUrl('abc', 64)).toBe('https://community.fastly.steamstatic.com/economy/image/abc/64fx64f');
  });

  it('knows names and icons of popular games', () => {
    expect(gameName(730)).toBe('Counter-Strike 2');
    expect(gameName(440)).toBe('App 440');
    expect(gameIconUrl(730)).toBe('/games/730.jpg');
    expect(gameIconUrl(440)).toBeNull();
  });
});

describe('validators', () => {
  it.each([
    ['', null],
    ['76561198000000001', null],
    ['7656119800000000', { steamId: true }],
    ['abc', { steamId: true }],
  ])('steamIdValidator(%j)', (value, expected) => {
    expect(steamIdValidator(new FormControl(value))).toEqual(expected);
  });

  it.each([
    ['', null],
    ['https://steamcommunity.com/tradeoffer/new/?partner=123&token=Ab-9_x', null],
    ['https://evil.example.com/tradeoffer/new/?partner=123&token=abc', { tradeLink: true }],
  ])('tradeLinkValidator(%j)', (value, expected) => {
    expect(tradeLinkValidator(new FormControl(value))).toEqual(expected);
  });

  it('describes the first error of a control', () => {
    expect(controlError(new FormControl('', { validators: () => ({ required: true }) }))).toBe(
      'This field is required.',
    );
    expect(controlError(new FormControl('x', { validators: () => ({ custom: true }) }))).toBe('This value is invalid.');
    expect(controlError(new FormControl('x'))).toBeNull();
  });
});

describe('errorMessage', () => {
  it('reads messages returned by the API', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 409, error: { message: 'Bot is already registered' } }))).toBe(
      'Bot is already registered',
    );
    expect(errorMessage(new HttpErrorResponse({ status: 400, error: { message: ['a is bad', 'b is bad'] } }))).toBe(
      'a is bad. b is bad',
    );
  });

  it('falls back to generic messages', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('Cannot reach the server');
    expect(errorMessage(new HttpErrorResponse({ status: 500, error: null }))).toBe(
      'Something went wrong. Please try again.',
    );
    expect(errorMessage(new Error('boom'))).toBe('Something went wrong. Please try again.');
  });
});

describe('summarizeBots', () => {
  it('sums inventories of all bots and lists distinct games', () => {
    const bots = [
      makeBot({
        inventories: [
          makeSummary({ count: 3, worth: 10.1 }),
          makeSummary({ id: 'b', appId: 570, count: 1, worth: 0.2 }),
        ],
      }),
      makeBot({ steamId: '2', inventories: [makeSummary({ id: 'c', count: 5, worth: 1 })] }),
      makeBot({ steamId: '3', inventories: [] }),
    ];

    expect(summarizeBots(bots)).toEqual({ bots: 3, inventories: 3, items: 9, worth: 11.3, games: [570, 730] });
  });
});
