import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Bot, BotInput, Inventory, InventorySummary } from '../../core/models';
import { summarizeBots } from './summary';

function sortBots(bots: Bot[]): Bot[] {
  return bots.sort((a, b) => a.name.localeCompare(b.name) || a.steamId.localeCompare(b.steamId));
}

function toSummary({ items: _items, ...summary }: Inventory): InventorySummary {
  return summary;
}

interface BotsState {
  ownerSteamId: string | null;
  bots: Bot[];
  loaded: boolean;
  loading: boolean;
  error: unknown;
}

const EMPTY_STATE: BotsState = { ownerSteamId: null, bots: [], loaded: false, loading: false, error: null };

@Injectable({ providedIn: 'root' })
export class BotsStore {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly state = signal<BotsState>(EMPTY_STATE);
  private readonly current = computed(() => {
    const state = this.state();
    return state.ownerSteamId !== null && state.ownerSteamId === this.auth.user()?.steamId ? state : EMPTY_STATE;
  });
  private readonly inventoryDetails = signal<Record<string, Inventory | undefined>>({});
  private readonly busyIds = signal<ReadonlySet<string>>(new Set());

  readonly bots = computed(() => this.current().bots);
  readonly loaded = computed(() => this.current().loaded);
  readonly loading = computed(() => this.current().loading);
  readonly error = computed(() => this.current().error);
  readonly summary = computed(() => summarizeBots(this.bots()));

  bot(steamId: string): Bot | undefined {
    return this.bots().find(bot => bot.steamId === steamId);
  }

  inventory(id: string): Inventory | undefined {
    return this.inventoryDetails()[id];
  }

  isBusy(id: string): boolean {
    return this.busyIds().has(id);
  }

  async load(): Promise<void> {
    const steamId = this.auth.user()?.steamId;

    if (!steamId) {
      return;
    }

    if (this.state().ownerSteamId !== steamId) {
      this.state.set({ ...EMPTY_STATE, ownerSteamId: steamId });
      this.inventoryDetails.set({});
    }

    this.state.update(state => ({ ...state, loading: true, error: null }));

    try {
      const bots = await firstValueFrom(this.http.get<Bot[]>(`/api/bots/of-user/${steamId}`));
      this.state.update(state => ({ ...state, bots: sortBots(bots), loaded: true, loading: false }));
    } catch (error) {
      this.state.update(state => ({ ...state, loading: false, error }));
    }
  }

  async loadBot(steamId: string): Promise<void> {
    const bot = await firstValueFrom(this.http.get<Bot>(`/api/bots/${steamId}`));
    this.upsertBot(bot);
  }

  async create(input: BotInput): Promise<Bot> {
    const bot = await firstValueFrom(this.http.post<Bot>('/api/bots', input));
    this.upsertBot(bot);
    return bot;
  }

  async update(steamId: string, changes: Omit<BotInput, 'steamId'>): Promise<Bot> {
    const bot = await firstValueFrom(this.http.patch<Bot>(`/api/bots/${steamId}`, changes));
    this.upsertBot(bot);
    return bot;
  }

  async remove(steamId: string): Promise<void> {
    await this.withBusy(steamId, () => firstValueFrom(this.http.delete(`/api/bots/${steamId}`)));
    const removed = this.bot(steamId);
    this.updateBots(bots => bots.filter(bot => bot.steamId !== steamId));
    this.forgetInventories(removed?.inventories.map(inventory => inventory.id) ?? []);
  }

  async loadInventory(id: string): Promise<Inventory> {
    const inventory = await this.withBusy(id, () => firstValueFrom(this.http.get<Inventory>(`/api/inventories/${id}`)));
    this.storeInventory(inventory);
    return inventory;
  }

  async addInventory(botSteamId: string, appId: number, contextId: number): Promise<Inventory> {
    const inventory = await firstValueFrom(
      this.http.post<Inventory>('/api/inventories', { botSteamId, appId, contextId }),
    );
    this.storeInventory(inventory);
    return inventory;
  }

  async refreshInventory(id: string): Promise<Inventory> {
    const inventory = await this.withBusy(id, () =>
      firstValueFrom(this.http.put<Inventory>(`/api/inventories/${id}/refresh`, {})),
    );
    this.storeInventory(inventory);
    return inventory;
  }

  async removeInventory(id: string): Promise<void> {
    await this.withBusy(id, () => firstValueFrom(this.http.delete(`/api/inventories/${id}`)));
    this.updateBots(bots =>
      bots.map(bot => ({ ...bot, inventories: bot.inventories.filter(inventory => inventory.id !== id) })),
    );
    this.forgetInventories([id]);
  }

  private storeInventory(inventory: Inventory): void {
    this.inventoryDetails.update(details => ({ ...details, [inventory.id]: inventory }));

    const summary = toSummary(inventory);
    this.updateBots(bots =>
      bots.map(bot => {
        if (bot.steamId !== inventory.botSteamId) {
          return bot;
        }

        const others = bot.inventories.filter(existing => existing.id !== inventory.id);
        const inventories = [...others, summary].sort((a, b) => a.appId - b.appId || a.contextId - b.contextId);
        return { ...bot, inventories };
      }),
    );
  }

  private upsertBot(bot: Bot): void {
    this.updateBots(bots => [...bots.filter(existing => existing.steamId !== bot.steamId), bot]);
  }

  private updateBots(update: (bots: Bot[]) => Bot[]): void {
    this.state.update(state => ({ ...state, bots: sortBots(update(state.bots)) }));
  }

  private forgetInventories(ids: string[]): void {
    this.inventoryDetails.update(details =>
      Object.fromEntries(Object.entries(details).filter(([id]) => !ids.includes(id))),
    );
  }

  private async withBusy<T>(id: string, task: () => Promise<T>): Promise<T> {
    this.busyIds.update(ids => new Set(ids).add(id));

    try {
      return await task();
    } finally {
      this.busyIds.update(ids => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }
}
