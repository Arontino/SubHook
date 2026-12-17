import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';
import { trimString } from '../../common/validation/trim-string.js';

import { ServiceWebsiteDto } from './service-website.dto.js';

export class CreateServiceDto extends ServiceWebsiteDto {
  @ApiProperty({ example: 'Музыкальный сервис', maxLength: 100 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  declare name: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  declare categoryId: number;
}
