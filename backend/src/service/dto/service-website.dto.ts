import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsUrl, MaxLength } from 'class-validator';

export class ServiceWebsiteDto {
  @ApiPropertyOptional({ example: 'https://example.com', type: String, nullable: true })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() || null : value)
  @IsOptional()
  @MaxLength(2048)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true, disallow_auth: true })
  declare website?: string | null;
}
