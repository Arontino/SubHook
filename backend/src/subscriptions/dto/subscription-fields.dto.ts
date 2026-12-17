import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsISO8601, Matches } from 'class-validator';
import { Period } from '../../common/enums/billing-period.enum.js';
import { Currency } from '../../common/enums/currency.enum.js';
import {
  amountPattern,
  datePattern,
} from '../../common/validation/patterns.js';

export class SubscriptionFieldsDto {
  @ApiProperty({
    example: '499.00',
    description: 'Положительная десятичная строка, до 3 знаков после точки',
  })
  @Matches(amountPattern, {
    message: 'Введите положительную сумму с точностью до трёх знаков',
  })
  declare amount: string;

  @ApiProperty({ enum: Currency })
  @IsEnum(Currency)
  declare currency: Currency;

  @ApiProperty({ enum: Period })
  @IsEnum(Period)
  declare billingPeriod: Period;

  @ApiProperty({ example: '2026-01-31' })
  @Matches(datePattern)
  @IsISO8601(
    { strict: true },
    { message: 'Введите существующую календарную дату' },
  )
  declare firstChargeOn: string;
}
