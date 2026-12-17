import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { User } from '../users/user.model.js';
import { AnalyticsQueryDto } from './dto/analytics-query.dto.js';
import { MonthDto } from './dto/month.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Отчёты')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @ApiOperation({ summary: 'Аналитика расходов по фактическим оплатам' })
  @Get('analytics')
  analytics(@CurrentUser() user: User, @Query() query: AnalyticsQueryDto) {
    return this.reports.analytics(user.id, query.currency, query.month);
  }

  @ApiOperation({ summary: 'Расходы за месяц и календарь списаний' })
  @Get('overview')
  overview(@CurrentUser() user: User, @Query() query: MonthDto) {
    return this.reports.overview(user.id, query.month);
  }
}
