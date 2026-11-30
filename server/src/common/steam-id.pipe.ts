import { BadRequestException, Param, PipeTransform } from '@nestjs/common';

export const STEAM_ID_PATTERN = /^\d{17}$/;

export class ParseSteamIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!STEAM_ID_PATTERN.test(value)) {
      throw new BadRequestException('steamId must be a 17-digit SteamID64');
    }

    return value;
  }
}

export const SteamIdParam = (name = 'steamId'): ParameterDecorator => Param(name, new ParseSteamIdPipe());
