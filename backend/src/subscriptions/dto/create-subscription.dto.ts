import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { formId } from '../../common/validation/form-id.js';
import { SubscriptionFieldsDto } from './subscription-fields.dto.js';

export class CreateSubscriptionDto extends SubscriptionFieldsDto {
  @ApiProperty({ example: 1 })
  @Transform(formId)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  declare serviceId: number;
}
