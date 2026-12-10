import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Notifier } from '../../core/notifier';
import { PriceAttribution } from '../../shared/price-attribution/price-attribution';

const FEATURES = [
  {
    icon: 'smart_toy',
    title: 'All bots in one place',
    text: 'Keep SteamIDs, logins, trade links and 2FA status together.',
  },
  {
    icon: 'inventory_2',
    title: 'Inventories from Steam',
    text: 'Import any public inventory by AppID and context, then refresh it.',
  },
  {
    icon: 'attach_money',
    title: 'Live prices',
    text: 'CS2, Dota 2, TF2 and Rust items are priced in USD every few hours.',
  },
];

@Component({
  selector: 'app-home-page',
  imports: [MatButtonModule, MatIcon, RouterLink, PriceAttribution],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);

  readonly error = input<string>();
  protected readonly features = FEATURES;
  protected readonly startingDemo = signal(false);

  protected async tryDemo(): Promise<void> {
    this.startingDemo.set(true);

    try {
      await this.auth.loginAsDemo();
      await this.router.navigateByUrl('/bots');
    } catch (error) {
      this.notifier.error(error);
    } finally {
      this.startingDemo.set(false);
    }
  }
}
