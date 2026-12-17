import { IntersectionType } from '@nestjs/swagger';
import { ServiceWebsiteDto } from '../../service/dto/service-website.dto.js';
import { CreateSubscriptionDto } from './create-subscription.dto.js';

export class SubscriptionRequestDto extends IntersectionType(CreateSubscriptionDto, ServiceWebsiteDto) {}
