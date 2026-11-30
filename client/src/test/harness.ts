import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentProviders, Provider } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Routes, withComponentInputBinding } from '@angular/router';
import { authInterceptor } from '../app/core/auth/auth.interceptor';
import { AuthService } from '../app/core/auth/auth.service';
import { TokenStore } from '../app/core/auth/token.store';
import { User } from '../app/core/models';
import { makeUser } from './fixtures';

export function setupTestBed(
  providers: (Provider | EnvironmentProviders)[] = [],
  routes: Routes = [],
): HttpTestingController {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      provideRouter(routes, withComponentInputBinding()),
      ...providers,
    ],
  });

  return TestBed.inject(HttpTestingController);
}

/** Signs in through the real AuthService, answering the profile request it makes. */
export async function signIn(http: HttpTestingController, user: User = makeUser()): Promise<void> {
  const login = TestBed.inject(AuthService).completeLogin('test-token');
  http.expectOne('/api/auth/profile').flush(user);
  await login;
}

export function signedInToken(): void {
  TestBed.inject(TokenStore).set('test-token');
}

/** Lets pending promises and signal effects run, then re-renders. */
export async function settle(fixture?: ComponentFixture<unknown>): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await new Promise(resolve => setTimeout(resolve));
    TestBed.tick();
  }

  if (fixture) {
    await fixture.whenStable();
  }
}

export function text(fixture: ComponentFixture<unknown>): string {
  return (fixture.nativeElement as HTMLElement).textContent.replace(/\s+/g, ' ').trim();
}

export function button(fixture: ComponentFixture<unknown>, label: string): HTMLButtonElement {
  const found = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button, a')].find(
    element => element.getAttribute('aria-label') === label || element.textContent.replace(/\s+/g, ' ').includes(label),
  );

  if (!found) {
    throw new Error(`Button "${label}" not found in: ${text(fixture)}`);
  }

  return found;
}

export function overlayText(): string {
  return (document.querySelector('.cdk-overlay-container')?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function overlayButton(label: string): HTMLButtonElement {
  const found = [...document.querySelectorAll<HTMLButtonElement>('.cdk-overlay-container button')].findLast(element =>
    element.textContent.includes(label),
  );

  if (!found) {
    throw new Error(`Overlay button "${label}" not found in: ${overlayText()}`);
  }

  return found;
}

export function setInput(selector: string, value: string): void {
  const input = document.querySelector<HTMLInputElement>(selector);

  if (!input) {
    throw new Error(`Input ${selector} not found`);
  }

  input.value = value;
  input.dispatchEvent(new Event('input'));
}
