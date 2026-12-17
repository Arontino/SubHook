import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { UsersModule } from '../users/users.module.js';
import { SupportAdminController, SupportController } from './support.controller.js';
import { SupportRequest } from './support-request.model.js';
import { SupportService } from './support.service.js';

@Module({
  imports: [SequelizeModule.forFeature([SupportRequest]), UsersModule],
  controllers: [SupportController, SupportAdminController],
  providers: [SupportService],
})
export class SupportModule {}
