import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { PageDto } from '../../common/dto/page.dto.js';

export class SupportQueryDto extends PageDto {
  @ApiPropertyOptional({ enum: ['open', 'closed'], default: 'open' })
  @IsIn(['open', 'closed'])
  status: 'open' | 'closed' = 'open';
}
