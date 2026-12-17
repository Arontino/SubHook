import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { Status } from '../../common/enums/subscription-status.enum.js';

export class SubscriptionStatusDto {
  @ApiProperty({ enum: Status })
  @IsEnum(Status)
  declare status: Status;
}
