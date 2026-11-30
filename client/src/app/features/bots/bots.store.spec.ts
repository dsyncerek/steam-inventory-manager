import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { BOT_ID, INVENTORY_ID, makeBot, makeInventory, makeSummary, makeUser, USER_ID } from '../../../test/fixtures';
import { setupTestBed, signIn } from '../../../test/harness';
import { AuthService } from '../../core/auth/auth.service';
import { BotsStore } from './bots.store';

describe('BotsStore', () => {
  let http: HttpTestingController;
  let store: BotsStore;

  async function loadBots(bots = [makeBot()]): Promise<void> {
    const load = store.load();
    http.expectOne(`/api/bots/of-user/${USER_ID}`).flush(bots);
    await load;
  }

  beforeEach(async () => {
    http = setupTestBed();
    store = TestBed.inject(BotsStore);
    await signIn(http);
  });

  it('loads bots of the current user sorted by name', async () => {
    await loadBots([makeBot({ steamId: '2', name: 'Zeta' }), makeBot({ steamId: '1', name: 'Alpha' })]);

    expect(store.bots().map(bot => bot.name)).toEqual(['Alpha', 'Zeta']);
    expect(store.loaded()).toBe(true);
    expect(store.summary().bots).toBe(2);
  });

  it('keeps the error when loading fails', async () => {
    const load = store.load();
    http.expectOne(`/api/bots/of-user/${USER_ID}`).flush({}, { status: 500, statusText: 'Error' });
    await load;

    expect(store.error()).toBeTruthy();
    expect(store.loading()).toBe(false);
  });

  it("does not show the previous user's bots after switching accounts", async () => {
    await loadBots();

    await TestBed.inject(AuthService).logout();
    expect(store.bots()).toEqual([]);

    await signIn(http, makeUser({ steamId: '76561198000000002' }));
    expect(store.bots()).toEqual([]);
    expect(store.loaded()).toBe(false);
  });

  it('creates and updates bots', async () => {
    await loadBots([]);

    const create = store.create({
      steamId: BOT_ID,
      name: 'New',
      login: '',
      tradeLink: '',
      is2FA: false,
      isOnline: false,
    });
    const createRequest = http.expectOne({ method: 'POST', url: '/api/bots' });
    expect(createRequest.request.body).toMatchObject({ steamId: BOT_ID, name: 'New' });
    createRequest.flush(makeBot({ name: 'New' }));
    await create;

    const update = store.update(BOT_ID, { name: 'Renamed', login: '', tradeLink: '', is2FA: true, isOnline: true });
    http.expectOne({ method: 'PATCH', url: `/api/bots/${BOT_ID}` }).flush(makeBot({ name: 'Renamed' }));
    await update;

    expect(store.bots().map(bot => bot.name)).toEqual(['Renamed']);
  });

  it('removes a bot together with its cached inventories', async () => {
    await loadBots();
    const load = store.loadInventory(INVENTORY_ID);
    http.expectOne(`/api/inventories/${INVENTORY_ID}`).flush(makeInventory());
    await load;

    const remove = store.remove(BOT_ID);
    expect(store.isBusy(BOT_ID)).toBe(true);
    http.expectOne({ method: 'DELETE', url: `/api/bots/${BOT_ID}` }).flush(null);
    await remove;

    expect(store.bots()).toEqual([]);
    expect(store.inventory(INVENTORY_ID)).toBeUndefined();
    expect(store.isBusy(BOT_ID)).toBe(false);
  });

  it('adds a new inventory to its bot right away', async () => {
    await loadBots([makeBot({ inventories: [] })]);

    const add = store.addInventory(BOT_ID, 730, 2);
    http.expectOne({ method: 'POST', url: '/api/inventories' }).flush(makeInventory({ count: 3, worth: 25 }));
    await add;

    expect(store.bot(BOT_ID)?.inventories).toEqual([makeSummary({ count: 3, worth: 25 })]);
    expect(store.inventory(INVENTORY_ID)?.items).toHaveLength(2);
    expect(store.summary()).toMatchObject({ inventories: 1, items: 3, worth: 25 });
  });

  it('updates the bot summary after a refresh', async () => {
    await loadBots();

    const refresh = store.refreshInventory(INVENTORY_ID);
    expect(store.isBusy(INVENTORY_ID)).toBe(true);
    http
      .expectOne({ method: 'PUT', url: `/api/inventories/${INVENTORY_ID}/refresh` })
      .flush(makeInventory({ count: 10, worth: 99 }));
    await refresh;

    expect(store.bot(BOT_ID)?.inventories[0]).toMatchObject({ count: 10, worth: 99 });
    expect(store.isBusy(INVENTORY_ID)).toBe(false);
  });

  it('removes a deleted inventory from its bot so summaries stay consistent', async () => {
    await loadBots([makeBot({ inventories: [makeSummary(), makeSummary({ id: 'inv-2', appId: 570 })] })]);

    const remove = store.removeInventory(INVENTORY_ID);
    http.expectOne({ method: 'DELETE', url: `/api/inventories/${INVENTORY_ID}` }).flush(null);
    await remove;

    expect(store.bot(BOT_ID)?.inventories.map(inventory => inventory.id)).toEqual(['inv-2']);
    expect(store.summary().inventories).toBe(1);
  });

  it('loads a single bot that is not in the list yet', async () => {
    await loadBots([]);

    const load = store.loadBot(BOT_ID);
    http.expectOne(`/api/bots/${BOT_ID}`).flush(makeBot());
    await load;

    expect(store.bot(BOT_ID)).toBeDefined();
  });

  it('does not load anything when signed out', async () => {
    await TestBed.inject(AuthService).logout();

    await store.load();

    http.expectNone(() => true);
  });
});
