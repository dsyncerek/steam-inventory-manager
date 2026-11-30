import { ForbiddenException } from '@nestjs/common';
import { User } from '../user/entity/user.entity';
import { PermissionsEnum } from './permissions.enum';
import { rolesConfig } from './roles.config';

export function hasPermission(user: Pick<User, 'roles'>, permission: PermissionsEnum): boolean {
  return user.roles.some(role => rolesConfig[role].includes(permission));
}

export function hasAnyPermission(user: Pick<User, 'roles'>, permissions: readonly PermissionsEnum[]): boolean {
  return permissions.some(permission => hasPermission(user, permission));
}

export function assertCanAccess(user: User, ownerSteamId: string, anyPermission: PermissionsEnum): void {
  if (user.steamId !== ownerSteamId && !hasPermission(user, anyPermission)) {
    throw new ForbiddenException('You do not have access to this resource');
  }
}
