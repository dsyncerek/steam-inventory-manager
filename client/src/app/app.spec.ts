import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeUser, USER_ID } from '../test/fixtures';
import { button, settle, setupTestBed, signIn, text } from '../test/harness';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { EXTERNAL_NAVIGATION } from './core/external-navigation';
import { ThemeService } from './core/theme.service';

describe('app shell', () => {
  let http: HttpTestingController;
  const navigateTo = vi.fn();

  beforeEach(() => {
    navigateTo.mockReset();
    http = setupTestBed([{ provide: EXTERNAL_NAVIGATION, useValue: navigateTo }], routes);
  });

  it('offers Steam login and the demo when it is enabled', async () => {
    TestBed.inject(AuthService).options.set({ demo: true });
    const harness = await RouterTestingHarness.create('/');
    const fixture = harness.fixture;

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.steam-button')?.click();
    expect(navigateTo).toHaveBeenCalledWith('/api/auth/steam');

    button(fixture, 'Try the demo').click();
    http.expectOne('/api/auth/demo').flush({ token: 'demo-token' });
    await vi.waitFor(() => {
      http.expectOne('/api/auth/profile').flush(makeUser());
    });
    await vi.waitFor(() => {
      http.expectOne(`/api/bots/of-user/${USER_ID}`).flush([]);
    });

    expect(TestBed.inject(Router).url).toBe('/bots');
  });

  it('hides the demo button when demo mode is off and shows login errors', async () => {
    const harness = await RouterTestingHarness.create('/?error=steam_login_failed');

    expect(text(harness.fixture)).toContain('Signing in failed');
    expect(text(harness.fixture)).not.toContain('Try the demo');
    expect(text(harness.fixture)).toContain('Prices in USD · Data by TastyRock');
    expect(
      (harness.fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('app-price-attribution a')?.href,
    ).toBe('https://tastyrock.com/');
  });

  it('shows a dashboard link for signed-in users', async () => {
    await signIn(http);
    const harness = await RouterTestingHarness.create('/');

    expect(text(harness.fixture)).toContain('Go to dashboard');
  });

  it('renders the not found page', async () => {
    const harness = await RouterTestingHarness.create('/missing');

    expect(text(harness.fixture)).toContain('Page not found');
  });

  it('shows the account menu and cycles the theme', async () => {
    await signIn(http);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(button(fixture, 'Account menu')).toBeDefined();

    const theme = TestBed.inject(ThemeService);
    expect(theme.preference()).toBe('system');

    button(fixture, 'Theme: system').click();
    await settle(fixture);
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(localStorage.getItem('sim.theme')).toBe('light');

    button(fixture, 'Theme: light').click();
    await settle(fixture);
    expect(document.documentElement.dataset['theme']).toBe('dark');

    button(fixture, 'Theme: dark').click();
    await settle(fixture);
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('restores the stored theme preference', () => {
    localStorage.setItem('sim.theme', 'dark');
    expect(TestBed.inject(ThemeService).preference()).toBe('dark');
  });

  it('ignores invalid stored theme values', () => {
    localStorage.setItem('sim.theme', 'neon');
    expect(TestBed.inject(ThemeService).preference()).toBe('system');
  });
});
