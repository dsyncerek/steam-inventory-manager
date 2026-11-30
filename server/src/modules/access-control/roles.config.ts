import { PermissionsEnum } from './permissions.enum';
import { RolesEnum } from './roles.enum';

export type RolesConfig = Record<RolesEnum, readonly PermissionsEnum[]>;

export const rolesConfig: RolesConfig = {
  [RolesEnum.User]: [
    PermissionsEnum.BotGetAllByUserOwn,
    PermissionsEnum.BotGetOwn,
    PermissionsEnum.BotCreateOwn,
    PermissionsEnum.BotUpdateOwn,
    PermissionsEnum.BotDeleteOwn,
    PermissionsEnum.InventoryGetAllByUserOwn,
    PermissionsEnum.InventoryGetAllByBotOwn,
    PermissionsEnum.InventoryGetOwn,
    PermissionsEnum.InventoryCreateOwn,
    PermissionsEnum.InventoryRefreshOwn,
    PermissionsEnum.InventoryDeleteOwn,
    PermissionsEnum.ItemGetAll,
    PermissionsEnum.ItemGetAny,
  ],
  [RolesEnum.ItemsManager]: [
    PermissionsEnum.ItemGetAll,
    PermissionsEnum.ItemGetAny,
    PermissionsEnum.ItemUpdateAny,
    PermissionsEnum.ItemDeleteAny,
  ],
  [RolesEnum.Admin]: Object.values(PermissionsEnum),
};
