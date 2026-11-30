import { ChangeDetectionStrategy, Component, inject, Injectable, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { Bot } from '../../../core/models';
import { errorMessage, Notifier } from '../../../core/notifier';
import { controlError, steamIdValidator, tradeLinkValidator } from '../../../shared/validators';
import { BotsStore } from '../bots.store';

export interface BotFormData {
  bot?: Bot;
}

@Component({
  selector: 'app-bot-form',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggle,
    MatProgressBar,
  ],
  templateUrl: './bot-form-dialog.html',
  styleUrl: './bot-form-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotForm {
  private readonly store = inject(BotsStore);
  private readonly notifier = inject(Notifier);
  private readonly dialogRef = inject<MatDialogRef<BotForm, Bot>>(MatDialogRef);
  protected readonly bot = inject<BotFormData>(MAT_DIALOG_DATA).bot;

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly controlError = controlError;
  protected readonly tradeLinkHelp = 'https://steamcommunity.com/my/tradeoffers/privacy#trade_offer_access_url';

  protected readonly form = inject(FormBuilder).nonNullable.group({
    steamId: [{ value: this.bot?.steamId ?? '', disabled: !!this.bot }, [Validators.required, steamIdValidator]],
    name: [this.bot?.name ?? '', Validators.maxLength(64)],
    login: [this.bot?.login ?? '', Validators.maxLength(64)],
    tradeLink: [this.bot?.tradeLink ?? '', tradeLinkValidator],
    is2FA: [this.bot?.is2FA ?? false],
    isOnline: [this.bot?.isOnline ?? false],
  });

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    const { steamId, ...changes } = this.form.getRawValue();

    try {
      const saved = this.bot
        ? await this.store.update(this.bot.steamId, changes)
        : await this.store.create({ steamId, ...changes });
      this.notifier.success(this.bot ? 'Bot has been updated' : 'Bot has been added');
      this.dialogRef.close(saved);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}

@Injectable({ providedIn: 'root' })
export class BotFormDialog {
  private readonly dialog = inject(MatDialog);

  open(bot?: Bot): MatDialogRef<BotForm, Bot> {
    return this.dialog.open<BotForm, BotFormData, Bot>(BotForm, { data: { bot } });
  }
}
