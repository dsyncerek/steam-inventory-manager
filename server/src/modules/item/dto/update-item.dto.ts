import { IsNumber, Min, ValidateIf } from 'class-validator';

export class UpdateItemDto {
  @ValidateIf((_dto: UpdateItemDto, value: unknown) => value !== null)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 3 })
  @Min(0)
  price: number | null;
}
