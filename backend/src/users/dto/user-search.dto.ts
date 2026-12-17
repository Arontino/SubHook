import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PageDto } from '../../common/dto/page.dto.js';

export class UserSearchDto extends PageDto {
  @ApiPropertyOptional({ description: 'Email, часть email или точный ID' })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  declare q?: string;
}
