import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

export class MonthDto {
  @ApiPropertyOptional({ example: '2026-12' })
  @IsOptional()
  @Matches(/^(?:19\d{2}|[2-9]\d{3})-(?:0[1-9]|1[0-2])$/)
  declare month?: string;
}
