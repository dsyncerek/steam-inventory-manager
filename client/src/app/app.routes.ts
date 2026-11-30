import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { CallbackPage } from './core/auth/callback.page';
import { HomePage } from './features/home/home.page';
import { NotFoundPage } from './features/not-found/not-found.page';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Steam Inventory Manager' },
  { path: 'callback', component: CallbackPage, title: 'Signing in…' },
  {
    path: 'bots',
    canActivate: [authGuard],
    loadChildren: () => import('./features/bots/bots.routes').then(m => m.botsRoutes),
  },
  { path: '**', component: NotFoundPage, title: 'Not found' },
];
