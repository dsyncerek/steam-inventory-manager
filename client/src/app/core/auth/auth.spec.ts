import { HttpClient } from '@angular/common/http';
import { HttpTestingController } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeUser } from '../../../test/fixtures';
import { setupTestBed, signedInToken, signIn } from '../../../test/harness';
import { EXTERNAL_NAVIGATION } from '../external-navigation';
import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { CallbackPage } from './callback.page';
import { TokenStore } from './token.store';

@Component({ template: '' })
class Blank {}

describe('authentication', () => {
  let http: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  const navigateTo = vi.fn();

  beforeEach(() => {
    navigateTo.mockReset();
    http = setupTestBed(
      [{ provide: EXTERNAL_NAVIGATION, useValue: navigateTo }],
      [
        { path: '', component: Blank },
        { path: 'callback', component: CallbackPage },
        { path: 'bots', component: Blank, canActivate: [authGuard] },
      ],
    );
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  describe('AuthService', () => {
    it('loads login options and skips the profile without a token', async () => {
      const init = auth.init();
      http.expectOne('/api/auth/options').flush({ demo: true });
      http.expectNone('/api/auth/profile');
      await init;

      expect(auth.options()).toEqual({ demo: true });
      expect(auth.isAuthenticated()).toBe(false);
    });

    it('restores the session from a stored token', async () => {
      signedInToken();

      const init = auth.init();
      http.expectOne('/api/auth/options').flush({ demo: false });
      const profile = http.expectOne('/api/auth/profile');
      expect(profile.request.headers.get('Authorization')).toBe('Bearer test-token');
      profile.flush(makeUser());
      await init;

      expect(auth.user()?.steamId).toBe(makeUser().steamId);
    });

    it('drops an invalid stored token', async () => {
      signedInToken();

      const init = auth.init();
      http.expectOne('/api/auth/options').flush({}, { status: 500, statusText: 'Error' });
      http.expectOne('/api/auth/profile').flush({}, { status: 401, statusText: 'Unauthorized' });
      await init;

      expect(auth.isAuthenticated()).toBe(false);
      expect(auth.options()).toEqual({ demo: false });
      expect(TestBed.inject(TokenStore).token()).toBeNull();
      expect(localStorage.getItem('sim.token')).toBeNull();
    });

    it('signs in as the demo user', async () => {
      const login = auth.loginAsDemo();
      http.expectOne({ method: 'POST', url: '/api/auth/demo' }).flush({ token: 'demo-token' });
      await Promise.resolve();
      http.expectOne('/api/auth/profile').flush(makeUser({ steamId: '76561190000000000' }));
      await login;

      expect(auth.user()?.steamId).toBe('76561190000000000');
      expect(localStorage.getItem('sim.token')).toBe('demo-token');
    });

    it('redirects to the Steam login endpoint', () => {
      auth.loginWithSteam();

      expect(navigateTo).toHaveBeenCalledWith('/api/auth/steam');
    });

    it('signs out and goes back home', async () => {
      await signIn(http);
      await router.navigateByUrl('/bots');

      await auth.logout();

      expect(auth.isAuthenticated()).toBe(false);
      expect(router.url).toBe('/');
    });
  });

  describe('authInterceptor', () => {
    it('does not send the token to other origins', async () => {
      signedInToken();

      const request = firstValueFrom(TestBed.inject(HttpClient).get('https://example.com/api/x'));
      const pending = http.expectOne('https://example.com/api/x');
      expect(pending.request.headers.has('Authorization')).toBe(false);
      pending.flush({});
      await request;
    });

    it('signs out when the API rejects the token', async () => {
      await signIn(http);
      await router.navigateByUrl('/bots');

      const request = firstValueFrom(TestBed.inject(HttpClient).get('/api/bots/of-user/1'));
      http.expectOne('/api/bots/of-user/1').flush({}, { status: 401, statusText: 'Unauthorized' });

      await expect(request).rejects.toMatchObject({ status: 401 });
      expect(auth.isAuthenticated()).toBe(false);
      await vi.waitFor(() => {
        expect(router.url).toBe('/');
      });
    });

    it('keeps the session on other errors', async () => {
      await signIn(http);

      const request = firstValueFrom(TestBed.inject(HttpClient).get('/api/bots/x'));
      http.expectOne('/api/bots/x').flush({}, { status: 403, statusText: 'Forbidden' });

      await expect(request).rejects.toMatchObject({ status: 403 });
      expect(auth.isAuthenticated()).toBe(true);
    });
  });

  describe('authGuard', () => {
    it('lets signed-in users through and redirects others home', async () => {
      await router.navigateByUrl('/bots');
      expect(router.url).toBe('/');

      await signIn(http);
      await router.navigateByUrl('/bots');
      expect(router.url).toBe('/bots');
    });
  });

  describe('CallbackPage', () => {
    it('stores the token from the URL fragment and opens the dashboard', async () => {
      const harness = await RouterTestingHarness.create();
      void harness.navigateByUrl('/callback#token=abc.def.ghi');
      await vi.waitFor(() => {
        http.expectOne('/api/auth/profile').flush(makeUser());
      });

      await vi.waitFor(() => {
        expect(router.url).toBe('/bots');
      });
      expect(localStorage.getItem('sim.token')).toBe('abc.def.ghi');
    });

    it('returns home with an error when Steam login failed', async () => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/callback#error=steam_login_failed');

      await vi.waitFor(() => {
        expect(router.url).toBe('/?error=steam_login_failed');
      });
      expect(auth.isAuthenticated()).toBe(false);
    });
  });
});
