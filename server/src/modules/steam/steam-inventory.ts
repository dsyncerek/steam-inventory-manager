import { z } from 'zod';

export const steamInventoryPageSchema = z.object({
  assets: z
    .array(z.object({ classid: z.string(), instanceid: z.string().optional(), amount: z.coerce.number() }))
    .optional(),
  descriptions: z
    .array(
      z.object({
        classid: z.string(),
        instanceid: z.string().optional(),
        market_hash_name: z.string(),
        icon_url: z.string(),
        icon_url_large: z.string().optional(),
        tags: z.array(z.object({ category: z.string(), color: z.string().optional() })).optional(),
      }),
    )
    .optional(),
  more_items: z.union([z.boolean(), z.number()]).optional(),
  last_assetid: z.string().optional(),
});

export type SteamInventoryPage = z.infer<typeof steamInventoryPageSchema>;
type SteamAsset = NonNullable<SteamInventoryPage['assets']>[number];
type SteamDescription = NonNullable<SteamInventoryPage['descriptions']>[number];

export interface SteamInventoryItem {
  classId: string;
  name: string;
  icon: string;
  color: string | null;
  quantity: number;
}

export function aggregateInventory(assets: SteamAsset[], descriptions: SteamDescription[]): SteamInventoryItem[] {
  const descriptionsByClassId = new Map(descriptions.map(description => [description.classid, description]));
  const items = new Map<string, SteamInventoryItem>();

  for (const asset of assets) {
    const existing = items.get(asset.classid);

    if (existing) {
      existing.quantity += asset.amount;
      continue;
    }

    const description = descriptionsByClassId.get(asset.classid);

    if (description) {
      items.set(asset.classid, {
        classId: asset.classid,
        name: description.market_hash_name,
        icon: description.icon_url_large ?? description.icon_url,
        color: description.tags?.find(tag => tag.category === 'Rarity')?.color?.toLowerCase() ?? null,
        quantity: asset.amount,
      });
    }
  }

  return [...items.values()];
}
