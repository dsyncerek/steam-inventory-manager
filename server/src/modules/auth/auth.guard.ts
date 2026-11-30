import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasAnyPermission } from '../access-control/access-control';
import { PermissionsEnum } from '../access-control/permissions.enum';
import { AUTH_PERMISSIONS_KEY, AuthenticatedRequest } from './auth.decorators';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permissions = this.reflector.getAllAndOverride<PermissionsEnum[] | undefined>(AUTH_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!permissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.user = await this.authService.authenticate(request.headers.authorization);

    if (permissions.length > 0 && !hasAnyPermission(request.user, permissions)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
