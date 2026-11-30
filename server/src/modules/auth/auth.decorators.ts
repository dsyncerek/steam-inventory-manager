import { applyDecorators, createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { PermissionsEnum } from '../access-control/permissions.enum';
import { User } from '../user/entity/user.entity';

export const AUTH_PERMISSIONS_KEY = 'auth:permissions';

export type AuthenticatedRequest = Request & { user: User };

/**
 * Requires a valid bearer token. When permissions are given, the user needs at least one of them.
 */
export function Auth(...permissions: PermissionsEnum[]): MethodDecorator & ClassDecorator {
  return applyDecorators(
    SetMetadata(AUTH_PERMISSIONS_KEY, permissions),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Missing or invalid token' }),
    ApiForbiddenResponse({ description: 'Insufficient permissions' }),
  );
}

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): User => {
  return context.switchToHttp().getRequest<AuthenticatedRequest>().user;
});
