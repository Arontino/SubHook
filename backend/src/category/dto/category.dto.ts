import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimString } from '../../common/validation/trim-string.js';

export class CategoryDto {
  @ApiProperty({ example: 'Музыка', maxLength: 60 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  declare name: string;
}
