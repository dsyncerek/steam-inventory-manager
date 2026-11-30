import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BOT_ID, makeBot, makeInventory, USER_ID } from '../../test/fixtures';
import { overlayButton, overlayText, settle, setInput, setupTestBed, signIn } from '../../test/harness';
import { BotFormDialog } from './bots/bot-form-dialog/bot-form-dialog';
import { BotsStore } from './bots/bots.store';
import { AddInventoryDialog } from './inventory/add-inventory-dialog/add-inventory-dialog';

describe('dialogs', () => {
  let http: HttpTestingController;
  let store: BotsStore;

  beforeEach(async () => {
    http = setupTestBed();
    store = TestBed.inject(BotsStore);
    await signIn(http);
    const load = store.load();
    http.expectOne(`/api/bots/of-user/${USER_ID}`).flush([]);
    await load;
  });

  describe('BotFormDialog', () => {
    it('validates fields before sending anything', async () => {
      TestBed.inject(BotFormDialog).open();
      await settle();

      setInput('input[formcontrolname="steamId"]', '123');
      setInput('input[formcontrolname="tradeLink"]', 'https://evil.example.com');
      overlayButton('Add bot').click();
      await settle();

      expect(overlayText()).toContain('Enter a 17-digit SteamID64.');
      expect(overlayText()).toContain('Enter a Steam trade offer URL.');
      http.expectNone('/api/bots');
    });

    it('keeps the dialog open and shows the API error', async () => {
      const dialogRef = TestBed.inject(BotFormDialog).open();
      await settle();

      setInput('input[formcontrolname="steamId"]', BOT_ID);
      overlayButton('Add bot').click();
      http
        .expectOne({ method: 'POST', url: '/api/bots' })
        .flush({ message: `Bot ${BOT_ID} is already registered` }, { status: 409, statusText: 'Conflict' });
      await settle();

      expect(overlayText()).toContain(`Bot ${BOT_ID} is already registered`);
      expect(dialogRef.getState()).toBe(0);
    });

    it('adds a bot and closes', async () => {
      const dialogRef = TestBed.inject(BotFormDialog).open();
      const closed = firstValueFrom(dialogRef.afterClosed());
      await settle();

      setInput('input[formcontrolname="steamId"]', BOT_ID);
      setInput('input[formcontrolname="name"]', 'Storage');
      overlayButton('Add bot').click();
      const request = http.expectOne({ method: 'POST', url: '/api/bots' });
      expect(request.request.body).toEqual({
        steamId: BOT_ID,
        name: 'Storage',
        login: '',
        tradeLink: '',
        is2FA: false,
        isOnline: false,
      });
      request.flush(makeBot());

      await expect(closed).resolves.toMatchObject({ steamId: BOT_ID });
      expect(store.bots()).toHaveLength(1);
    });

    it('edits a bot without changing its SteamID', async () => {
      const dialogRef = TestBed.inject(BotFormDialog).open(makeBot());
      const closed = firstValueFrom(dialogRef.afterClosed());
      await settle();

      expect(document.querySelector<HTMLInputElement>('input[formcontrolname="steamId"]')?.disabled).toBe(true);
      setInput('input[formcontrolname="name"]', 'Renamed');
      overlayButton('Save').click();
      const request = http.expectOne({ method: 'PATCH', url: `/api/bots/${BOT_ID}` });
      expect(request.request.body).not.toHaveProperty('steamId');
      expect(request.request.body).toMatchObject({ name: 'Renamed', login: 'storage_bot', is2FA: true });
      request.flush(makeBot({ name: 'Renamed' }));

      await expect(closed).resolves.toMatchObject({ name: 'Renamed' });
    });
  });

  describe('AddInventoryDialog', () => {
    it('imports the selected game inventory', async () => {
      const dialogRef = TestBed.inject(AddInventoryDialog).open(BOT_ID);
      const closed = firstValueFrom(dialogRef.afterClosed());
      await settle();

      [...document.querySelectorAll<HTMLElement>('mat-chip-option')]
        .find(chip => chip.textContent.includes('Steam'))
        ?.querySelector('button')
        ?.click();
      await settle();
      overlayButton('Import from Steam').click();

      const request = http.expectOne({ method: 'POST', url: '/api/inventories' });
      expect(request.request.body).toEqual({ botSteamId: BOT_ID, appId: 753, contextId: 6 });
      request.flush(makeInventory({ appId: 753, contextId: 6 }));

      await expect(closed).resolves.toMatchObject({ appId: 753 });
    });

    it('shows Steam errors and stays open', async () => {
      const dialogRef = TestBed.inject(AddInventoryDialog).open(BOT_ID);
      await settle();

      setInput('input[formcontrolname="appId"]', '');
      overlayButton('Import from Steam').click();
      await settle();
      expect(overlayText()).toContain('This field is required.');
      http.expectNone('/api/inventories');

      setInput('input[formcontrolname="appId"]', '730');
      overlayButton('Import from Steam').click();
      http
        .expectOne('/api/inventories')
        .flush(
          { message: 'Steam inventory is private or unavailable for this game' },
          { status: 422, statusText: 'Unprocessable' },
        );
      await settle();

      expect(overlayText()).toContain('Steam inventory is private');
      expect(dialogRef.getState()).toBe(0);
      vi.clearAllTimers();
    });
  });
});
