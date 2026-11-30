import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { errorMessage } from '../../../core/notifier';
import { BotCard } from '../bot-card/bot-card';
import { BotFormDialog } from '../bot-form-dialog/bot-form-dialog';
import { BotsStore } from '../bots.store';

@Component({
  selector: 'app-bot-list-page',
  imports: [BotCard, MatButtonModule, MatIcon, MatProgressSpinner],
  templateUrl: './bot-list.page.html',
  styleUrl: './bot-list.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotListPage {
  protected readonly store = inject(BotsStore);
  protected readonly botForm = inject(BotFormDialog);
  protected readonly errorMessage = errorMessage;
}
