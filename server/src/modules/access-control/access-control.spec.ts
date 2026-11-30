import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ADMIN_ID, makeUser, OTHER_USER_ID, USER_ID } from '../../test/fixtures';
import { assertCanAccess, hasAnyPermission, hasPermission } from './access-control';
import { PermissionsEnum } from './permissions.enum';
import { RolesEnum } from './roles.enum';

describe('access control', () => {
  const user = makeUser();
  const admin = makeUser({ steamId: ADMIN_ID, roles: [RolesEnum.Admin] });
  const itemsManager = makeUser({ roles: [RolesEnum.ItemsManager] });

  it('grants permissions from every role of the user', () => {
    expect(hasPermission(user, PermissionsEnum.BotGetOwn)).toBe(true);
    expect(hasPermission(user, PermissionsEnum.BotGetAny)).toBe(false);
    expect(hasPermission(itemsManager, PermissionsEnum.ItemUpdateAny)).toBe(true);
    expect(
      hasPermission(makeUser({ roles: [RolesEnum.User, RolesEnum.ItemsManager] }), PermissionsEnum.ItemDeleteAny),
    ).toBe(true);
  });

  it('gives admins every permission', () => {
    for (const permission of Object.values(PermissionsEnum)) {
      expect(hasPermission(admin, permission)).toBe(true);
    }
  });

  it('checks whether the user has at least one of the permissions', () => {
    expect(hasAnyPermission(user, [PermissionsEnum.BotGetAny, PermissionsEnum.BotGetOwn])).toBe(true);
    expect(hasAnyPermission(user, [PermissionsEnum.UserGetAll])).toBe(false);
    expect(hasAnyPermission(user, [])).toBe(false);
  });

  describe('assertCanAccess', () => {
    it('allows owners to access their resources', () => {
      expect(() => {
        assertCanAccess(user, USER_ID, PermissionsEnum.BotGetAny);
      }).not.toThrow();
    });

    it("rejects access to other users' resources without the *:any permission", () => {
      expect(() => {
        assertCanAccess(user, OTHER_USER_ID, PermissionsEnum.BotGetAny);
      }).toThrow(ForbiddenException);
    });

    it("allows access to other users' resources with the *:any permission", () => {
      expect(() => {
        assertCanAccess(admin, OTHER_USER_ID, PermissionsEnum.BotGetAny);
      }).not.toThrow();
    });
  });
});
