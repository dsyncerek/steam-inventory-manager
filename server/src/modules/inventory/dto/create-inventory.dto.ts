import { IsInt, IsPositive, Matches } from 'class-validator';
import { STEAM_ID_PATTERN } from '../../../common/steam-id.pipe';

export class CreateInventoryDto {
  @Matches(STEAM_ID_PATTERN, { message: 'botSteamId must be a 17-digit SteamID64' })
  botSteamId: string;

  @IsInt()
  @IsPositive()
  appId: number;

  @IsInt()
  @IsPositive()
  contextId: number;
}
