import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PriceAttribution } from '../../../shared/price-attribution/price-attribution';
import { gameIconUrl, gameName } from '../../../shared/steam';
import { BotFormDialog } from '../bot-form-dialog/bot-form-dialog';
import { BotsStore } from '../bots.store';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterOutlet, PriceAttribution, MatButtonModule, MatIcon, MatTooltip, CurrencyPipe, DecimalPipe],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly store = inject(BotsStore);
  private readonly botForm = inject(BotFormDialog);

  protected readonly gameName = gameName;
  protected readonly gameIconUrl = gameIconUrl;

  ngOnInit(): void {
    void this.store.load();
  }

  protected addBot(): void {
    this.botForm.open();
  }
}
