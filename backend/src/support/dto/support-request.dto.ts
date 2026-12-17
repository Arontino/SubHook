import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { trimString } from '../../common/validation/trim-string.js';
import { SupportTopic } from '../support-request.model.js';

export class SupportRequestDto {
  @ApiProperty()
  @Transform(trimString)
  @IsEmail()
  @MaxLength(254)
  declare email: string;

  @ApiProperty({ enum: SupportTopic })
  @IsEnum(SupportTopic)
  declare topic: SupportTopic;

  @ApiPropertyOptional({ maxLength: 1000 })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  declare message?: string;
}
