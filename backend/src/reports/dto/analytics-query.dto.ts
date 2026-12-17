import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { Currency } from '../../common/enums/currency.enum.js';
import { MonthDto } from './month.dto.js';

export class AnalyticsQueryDto extends MonthDto {
  @ApiPropertyOptional({ enum: Currency, default: Currency.RUB })
  @IsEnum(Currency)
  currency: Currency = Currency.RUB;
}
