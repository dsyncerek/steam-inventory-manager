import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { readStorage, writeStorage } from './storage';

export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_KEY = 'sim.theme';
const ORDER: ThemePreference[] = ['system', 'light', 'dark'];

function isThemePreference(value: string | null): value is ThemePreference {
  return ORDER.includes(value as ThemePreference);
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly preference = signal<ThemePreference>(this.initialPreference());

  constructor() {
    effect(() => {
      const preference = this.preference();
      const root = this.document.documentElement;

      if (preference === 'system') {
        delete root.dataset['theme'];
      } else {
        root.dataset['theme'] = preference;
      }

      writeStorage(THEME_KEY, preference);
    });
  }

  cycle(): void {
    this.preference.update(current => ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] ?? 'system');
  }

  private initialPreference(): ThemePreference {
    const stored = readStorage(THEME_KEY);
    return isThemePreference(stored) ? stored : 'system';
  }
}
