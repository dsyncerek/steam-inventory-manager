import { Body, Controller, Delete, Get, HttpCode, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SteamIdParam } from '../../common/steam-id.pipe';
import { PermissionsEnum } from '../access-control/permissions.enum';
import { Auth } from '../auth/auth.decorators';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entity/user.entity';
import { UserService } from './user.service';

@Controller('users')
@ApiTags('Users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @Auth(PermissionsEnum.UserGetAll)
  async getAllUsers(): Promise<User[]> {
    return await this.userService.findAll();
  }

  @Get(':steamId')
  @Auth(PermissionsEnum.UserGetAny)
  async getUser(@SteamIdParam() steamId: string): Promise<User> {
    return await this.userService.findOne(steamId);
  }

  @Patch(':steamId')
  @Auth(PermissionsEnum.UserUpdateAny)
  async updateUser(@SteamIdParam() steamId: string, @Body() body: UpdateUserDto): Promise<User> {
    return await this.userService.update(steamId, body);
  }

  @Delete(':steamId')
  @HttpCode(204)
  @Auth(PermissionsEnum.UserDeleteAny)
  async deleteUser(@SteamIdParam() steamId: string): Promise<void> {
    await this.userService.remove(steamId);
  }
}
