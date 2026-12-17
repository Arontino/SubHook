import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ArchiveDto {
  @ApiProperty()
  @IsBoolean()
  declare archived: boolean;
}
