import { Injectable, signal } from '@angular/core';
import { readStorage, writeStorage } from '../storage';

const TOKEN_KEY = 'sim.token';

@Injectable({ providedIn: 'root' })
export class TokenStore {
  private readonly value = signal(readStorage(TOKEN_KEY));

  readonly token = this.value.asReadonly();

  set(token: string | null): void {
    writeStorage(TOKEN_KEY, token);
    this.value.set(token);
  }
}
