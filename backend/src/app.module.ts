import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { readDatabaseConfig } from '../config/database.config.cjs';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoryModule } from './category/category.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { ServiceModule } from './service/service.module.js';
import { SubscriptionsModule } from './subscriptions/subscriptions.module.js';
import { SupportModule } from './support/support.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    SequelizeModule.forRootAsync({
      useFactory: () => ({
        ...readDatabaseConfig(),
        autoLoadModels: true,
        synchronize: false,
        logging: false,
      }),
    }),
    AuthModule,
    UsersModule,
    SupportModule,
    CategoryModule,
    ServiceModule,
    SubscriptionsModule,
    PaymentsModule,
    ReportsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
