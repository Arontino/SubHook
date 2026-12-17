import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PageDto } from '../../common/dto/page.dto.js';
import { Status } from '../../common/enums/subscription-status.enum.js';
import { trimString } from '../../common/validation/trim-string.js';

export class SubscriptionQueryDto extends PageDto {
  @ApiPropertyOptional({ enum: ['due'], description: 'По ближайшему неоплаченному списанию' })
  @IsOptional()
  @IsIn(['due'])
  declare sort?: 'due';

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  declare q?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  declare status?: Status;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  declare categoryId?: number;
}
