import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class BlockUserDto {
  @ApiProperty()
  @IsBoolean()
  declare blocked: boolean;
}
