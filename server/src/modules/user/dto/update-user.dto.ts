import { ArrayNotEmpty, ArrayUnique, IsArray, IsEnum } from 'class-validator';
import { RolesEnum } from '../../access-control/roles.enum';

export class UpdateUserDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsEnum(RolesEnum, { each: true })
  roles: RolesEnum[];
}
