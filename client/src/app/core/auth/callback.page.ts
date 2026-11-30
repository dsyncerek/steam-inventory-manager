import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-callback-page',
  imports: [MatProgressSpinner],
  templateUrl: './callback.page.html',
  styleUrl: './callback.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CallbackPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  ngOnInit(): void {
    void this.finishLogin();
  }

  private async finishLogin(): Promise<void> {
    const params = new URLSearchParams(this.route.snapshot.fragment ?? '');
    const token = params.get('token');
    const success = token !== null && (await this.auth.completeLogin(token));

    await this.router.navigate(success ? ['/bots'] : ['/'], {
      queryParams: success ? {} : { error: params.get('error') ?? 'login_failed' },
      replaceUrl: true,
    });
  }
}
