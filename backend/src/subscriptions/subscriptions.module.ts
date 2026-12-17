import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CategoryModule } from '../category/category.module.js';
import { Payment } from '../payments/payment.model.js';
import { ServiceModule } from '../service/service.module.js';
import { Subscription } from './subscription.model.js';
import { SubscriptionsController } from './subscriptions.controller.js';
import { SubscriptionsService } from './subscriptions.service.js';

@Module({
  imports: [
    SequelizeModule.forFeature([Subscription, Payment]),
    CategoryModule,
    ServiceModule,
  ],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
