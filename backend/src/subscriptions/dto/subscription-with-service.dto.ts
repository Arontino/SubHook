import { ApiProperty, ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { trimString } from '../../common/validation/trim-string.js';
import { formId } from '../../common/validation/form-id.js';
import { ServiceWebsiteDto } from '../../service/dto/service-website.dto.js';
import { SubscriptionFieldsDto } from './subscription-fields.dto.js';

export class SubscriptionWithServiceDto extends IntersectionType(SubscriptionFieldsDto, ServiceWebsiteDto) {
  @ApiProperty({ example: 'Новый сервис', maxLength: 100 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  declare serviceName: string;

  @ApiPropertyOptional({
    example: 1,
    description:
      'Существующая категория. Укажите categoryId или categoryName',
  })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @Transform(formId)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  declare categoryId?: number;

  @ApiPropertyOptional({ example: 'Новая категория', maxLength: 60 })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  declare categoryName?: string;
}
