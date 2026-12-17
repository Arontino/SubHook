import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, Matches, ValidateIf } from 'class-validator';
import {
  amountPattern,
  datePattern,
} from '../../common/validation/patterns.js';

export class ConfirmPaymentDto {
  @ApiProperty({ example: '2026-01-31' })
  @Matches(datePattern)
  @IsISO8601({ strict: true })
  declare scheduledOn: string;

  @ApiProperty({ example: '2026-02-02' })
  @Matches(datePattern)
  @IsISO8601({ strict: true })
  declare paidOn: string;

  @ApiPropertyOptional({
    example: '499.00',
    description: 'Если не передано, используется сумма подписки',
  })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @Matches(amountPattern, {
    message: 'Введите положительную сумму с точностью до трёх знаков',
  })
  declare amount?: string;
}
