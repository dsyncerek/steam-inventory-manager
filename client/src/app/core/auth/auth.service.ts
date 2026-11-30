import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EXTERNAL_NAVIGATION } from '../external-navigation';
import { AuthOptions, User } from '../models';
import { TokenStore } from './token.store';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly navigateTo = inject(EXTERNAL_NAVIGATION);
  private readonly tokens = inject(TokenStore);
  private readonly profile = signal<User | null>(null);

  readonly user = computed(() => (this.tokens.token() ? this.profile() : null));
  readonly isAuthenticated = computed(() => this.user() !== null);
  readonly options = signal<AuthOptions>({ demo: false });

  async init(): Promise<void> {
    await Promise.all([this.loadOptions(), this.tokens.token() ? this.loadProfile() : null]);
  }

  loginWithSteam(): void {
    this.navigateTo('/api/auth/steam');
  }

  async loginAsDemo(): Promise<void> {
    const { token } = await firstValueFrom(this.http.post<{ token: string }>('/api/auth/demo', {}));
    await this.completeLogin(token);
  }

  async completeLogin(token: string): Promise<boolean> {
    this.tokens.set(token);
    await this.loadProfile();
    return this.isAuthenticated();
  }

  async logout(): Promise<void> {
    this.tokens.set(null);
    this.profile.set(null);
    await this.router.navigateByUrl('/');
  }

  private async loadOptions(): Promise<void> {
    try {
      this.options.set(await firstValueFrom(this.http.get<AuthOptions>('/api/auth/options')));
    } catch {
      this.options.set({ demo: false });
    }
  }

  private async loadProfile(): Promise<void> {
    try {
      this.profile.set(await firstValueFrom(this.http.get<User>('/api/auth/profile')));
    } catch {
      this.tokens.set(null);
      this.profile.set(null);
    }
  }
}
