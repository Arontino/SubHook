import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, Matches } from 'class-validator';
import {
  amountPattern,
  datePattern,
} from '../../common/validation/patterns.js';

export class UpdatePaymentDto {
  @ApiProperty({ example: '2026-02-02' })
  @Matches(datePattern)
  @IsISO8601({ strict: true })
  declare paidOn: string;

  @ApiProperty({ example: '499.00' })
  @Matches(amountPattern, {
    message: 'Введите положительную сумму с точностью до трёх знаков',
  })
  declare amount: string;
}
