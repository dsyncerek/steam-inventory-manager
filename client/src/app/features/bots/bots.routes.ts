import { Routes } from '@angular/router';
import { BotDetailPage } from './bot-detail/bot-detail.page';
import { BotListPage } from './bot-list/bot-list.page';
import { DashboardPage } from './dashboard/dashboard.page';

export const botsRoutes: Routes = [
  {
    path: '',
    component: DashboardPage,
    children: [
      { path: '', component: BotListPage, title: 'Bots · Steam Inventory Manager' },
      { path: ':steamId', component: BotDetailPage, title: 'Bot · Steam Inventory Manager' },
    ],
  },
];
