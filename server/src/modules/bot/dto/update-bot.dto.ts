import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateBotDto } from './create-bot.dto';

export class UpdateBotDto extends PartialType(OmitType(CreateBotDto, ['steamId', 'ownerSteamId'] as const)) {}
