import { IntersectionType, PartialType } from '@nestjs/swagger';
import { CreateSubscriptionDto } from './create-subscription.dto.js';
import { SubscriptionWithServiceDto } from './subscription-with-service.dto.js';

export class UpdateSubscriptionDto extends PartialType(
  IntersectionType(CreateSubscriptionDto, SubscriptionWithServiceDto),
  { skipNullProperties: false },
) {}
