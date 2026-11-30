import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../../core/notifier';
import { BotCard } from '../bot-card/bot-card';
import { BotsStore } from '../bots.store';

@Component({
  selector: 'app-bot-detail-page',
  imports: [BotCard, RouterLink, MatButtonModule, MatIcon, MatProgressSpinner],
  templateUrl: './bot-detail.page.html',
  styleUrl: './bot-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotDetailPage {
  private readonly store = inject(BotsStore);

  readonly steamId = input.required<string>();
  protected readonly bot = computed(() => this.store.bot(this.steamId()));
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const steamId = this.steamId();

      if (this.store.loaded() && !this.store.bot(steamId)) {
        this.store.loadBot(steamId).catch((error: unknown) => {
          this.error.set(
            error instanceof HttpErrorResponse && error.status === 404
              ? 'This bot does not exist.'
              : errorMessage(error),
          );
        });
      }
    });
  }
}
