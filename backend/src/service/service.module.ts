import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CategoryModule } from '../category/category.module.js';
import { Subscription } from '../subscriptions/subscription.model.js';
import { Service } from './service.model.js';
import { ServicesController } from './service.controller.js';
import { ServicesService } from './service.service.js';

@Module({
  imports: [
    SequelizeModule.forFeature([Service, Subscription]),
    CategoryModule,
  ],
  controllers: [ServicesController],
  providers: [ServicesService],
  exports: [ServicesService],
})
export class ServiceModule {}
