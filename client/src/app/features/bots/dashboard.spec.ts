import { HttpTestingController } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BOT_ID, INVENTORY_ID, makeBot, makeInventory, makeSummary, USER_ID } from '../../../test/fixtures';
import { button, overlayButton, overlayText, settle, setupTestBed, signIn } from '../../../test/harness';
import { routes } from '../../app.routes';

describe('bots dashboard', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  const page = (): string => (harness.routeNativeElement?.textContent ?? '').replace(/\s+/g, ' ');

  async function openDashboard(bots = [makeBot()], url = '/bots'): Promise<void> {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    http.expectOne(`/api/bots/of-user/${USER_ID}`).flush(bots);
    await settle(harness.fixture);
  }

  function flushInventory(inventory = makeInventory()): void {
    http.expectOne(`/api/inventories/${inventory.id}`).flush(inventory);
  }

  beforeEach(async () => {
    http = setupTestBed([], routes);
    await signIn(http);
  });

  it('shows bots with a summary and lazily loads items of the selected inventory', async () => {
    await openDashboard();
    flushInventory();
    await settle(harness.fixture);

    expect(page()).toContain('Storage');
    expect(page()).toContain('Bots1');
    expect(page()).toContain('$25.00');
    expect(page()).toContain('Counter-Strike 2');

    const attribution = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('app-price-attribution a');
    expect(attribution?.href).toBe('https://tastyrock.com/');
    expect(attribution?.textContent).toBe('TastyRock');

    const items = harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('app-item-card a');
    expect(items).toHaveLength(2);
    expect(items[0].href).toBe('https://steamcommunity.com/market/listings/730/AK-47%20%7C%20Redline%20(Field-Tested)');
    expect(items[0].textContent).toContain('×2');
    expect(items[1].textContent).toContain('—');
  });

  it('links bot names to their absolute detail page', async () => {
    await openDashboard([makeBot({ inventories: [] })]);

    const link = harness.routeNativeElement!.querySelector<HTMLAnchorElement>('h2 a');
    expect(link?.getAttribute('href')).toBe(`/bots/${BOT_ID}`);
  });

  it('shows an empty state with a call to action', async () => {
    await openDashboard([]);

    expect(page()).toContain('No bots yet');
    button(harness.fixture, 'Add your first bot').click();
    await settle(harness.fixture);

    expect(overlayText()).toContain('Add bot');
  });

  it('offers a retry when loading fails', async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/bots');
    http
      .expectOne(`/api/bots/of-user/${USER_ID}`)
      .flush({ message: 'Database is down' }, { status: 503, statusText: 'Unavailable' });
    await settle(harness.fixture);

    expect(page()).toContain('Database is down');

    button(harness.fixture, 'Try again').click();
    http.expectOne(`/api/bots/of-user/${USER_ID}`).flush([makeBot({ inventories: [] })]);
    await settle(harness.fixture);
    expect(page()).toContain('Storage');
  });

  it('refreshes and deletes an inventory without breaking the summary', async () => {
    await openDashboard([
      makeBot({ inventories: [makeSummary(), makeSummary({ id: 'inv-2', appId: 753, contextId: 6, worth: 5 })] }),
    ]);
    flushInventory();
    await settle(harness.fixture);

    button(harness.fixture, 'Refresh').click();
    http.expectOne(`/api/inventories/${INVENTORY_ID}/refresh`).flush(makeInventory({ count: 7, worth: 40 }));
    await settle(harness.fixture);
    expect(page()).toContain('Items7');

    button(harness.fixture, 'Delete').click();
    await settle(harness.fixture);
    expect(overlayText()).toContain('Delete inventory?');
    overlayButton('Delete').click();
    await vi.waitFor(() => {
      http.expectOne({ method: 'DELETE', url: `/api/inventories/${INVENTORY_ID}` }).flush(null);
    });
    await vi.waitFor(() => {
      flushInventory(makeInventory({ id: 'inv-2', appId: 753, contextId: 6 }));
    });
    await settle(harness.fixture);

    expect(page()).toContain('Inventories1');
    expect(page()).toContain('Steam · 6');
    expect(page()).not.toContain('Counter-Strike 2');
  });

  it('keeps the inventory when deletion is cancelled', async () => {
    await openDashboard();
    flushInventory();
    await settle(harness.fixture);

    button(harness.fixture, 'Delete').click();
    await settle(harness.fixture);
    overlayButton('Cancel').click();
    await settle(harness.fixture);

    http.expectNone({ method: 'DELETE' });
    expect(page()).toContain('Counter-Strike 2');
  });

  it('shows a retry when items fail to load', async () => {
    await openDashboard();
    http.expectOne(`/api/inventories/${INVENTORY_ID}`).flush({}, { status: 500, statusText: 'Error' });
    await settle(harness.fixture);

    expect(page()).toContain('Items could not be loaded');
    button(harness.fixture, 'Retry').click();
    flushInventory();
    await settle(harness.fixture);
    expect(harness.routeNativeElement!.querySelectorAll('app-item-card')).toHaveLength(2);
  });

  it('deletes a bot from its detail page and returns to the list', async () => {
    await openDashboard([makeBot({ inventories: [] })], `/bots/${BOT_ID}`);

    button(harness.fixture, 'More actions').click();
    await settle(harness.fixture);
    overlayButton('Delete').click();
    await settle(harness.fixture);
    expect(overlayText()).toContain('Delete bot?');
    overlayButton('Delete').click();
    await vi.waitFor(() => {
      http.expectOne({ method: 'DELETE', url: `/api/bots/${BOT_ID}` }).flush(null);
    });
    await settle(harness.fixture);

    expect(page()).toContain('No bots yet');
  });

  it('loads a bot that is not in the list and reports missing bots', async () => {
    await openDashboard([], `/bots/${BOT_ID}`);
    http.expectOne(`/api/bots/${BOT_ID}`).flush(makeBot({ inventories: [] }));
    await settle(harness.fixture);
    expect(page()).toContain('Storage');
    expect(harness.routeNativeElement!.querySelector('h2 a')).toBeNull();

    await harness.navigateByUrl('/bots/76561198000000999');
    http.expectOne('/api/bots/76561198000000999').flush({}, { status: 404, statusText: 'Not Found' });
    await settle(harness.fixture);
    expect(page()).toContain('This bot does not exist.');
  });
});
