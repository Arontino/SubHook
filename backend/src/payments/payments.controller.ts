import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { User } from '../users/user.model.js';
import { PaymentQueryDto } from './dto/payment-query.dto.js';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto.js';
import { UpdatePaymentDto } from './dto/update-payment.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('Платежи')
@ApiBearerAuth()
@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @ApiOperation({ summary: 'История платежей' })
  @Get('payments')
  list(@CurrentUser() user: User, @Query() query: PaymentQueryDto) {
    return this.payments.list(user.id, query);
  }

  @ApiOperation({ summary: 'Платёж по идентификатору' })
  @Get('payments/:id')
  get(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.payments.get(user.id, id);
  }

  @ApiOperation({ summary: 'Подтверждение списания' })
  @Post('subscriptions/:id/payments')
  confirm(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ConfirmPaymentDto,
  ) {
    return this.payments.confirm(user.id, id, dto);
  }

  @ApiOperation({ summary: 'Редактирование платежа' })
  @Patch('payments/:id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePaymentDto,
  ) {
    return this.payments.update(user.id, id, dto);
  }

  @ApiOperation({ summary: 'Удаление платежа' })
  @Delete('payments/:id')
  @HttpCode(204)
  delete(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.payments.delete(user.id, id);
  }
}
