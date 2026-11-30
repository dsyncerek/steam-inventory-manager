import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { STEAM_ID_PATTERN } from '../../../common/steam-id.pipe';

export const TRADE_LINK_PATTERN = /^(https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=\d+&token=[\w-]+)?$/;

export class CreateBotDto {
  @Matches(STEAM_ID_PATTERN, { message: 'steamId must be a 17-digit SteamID64' })
  steamId: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  login?: string;

  @IsOptional()
  @Matches(TRADE_LINK_PATTERN, { message: 'tradeLink must be a Steam trade offer URL' })
  tradeLink?: string;

  @IsOptional()
  @IsBoolean()
  is2FA?: boolean;

  @IsOptional()
  @IsBoolean()
  isOnline?: boolean;

  /** Defaults to the current user. Assigning another owner requires the bot:create:any permission. */
  @IsOptional()
  @Matches(STEAM_ID_PATTERN, { message: 'ownerSteamId must be a 17-digit SteamID64' })
  ownerSteamId?: string;
}
