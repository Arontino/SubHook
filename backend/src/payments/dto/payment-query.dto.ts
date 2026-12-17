import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PageDto } from '../../common/dto/page.dto.js';
import { Currency } from '../../common/enums/currency.enum.js';
import { MonthDto } from '../../reports/dto/month.dto.js';

export class PaymentQueryDto extends IntersectionType(PageDto, MonthDto) {
  @ApiPropertyOptional({ enum: Currency })
  @IsOptional()
  @IsEnum(Currency)
  declare currency?: Currency;
}
