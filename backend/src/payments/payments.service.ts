import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, type WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import type { PaymentQueryDto } from './dto/payment-query.dto.js';
import { Status } from '../common/enums/subscription-status.enum.js';
import { isOccurrence, monthEnd, today } from '../subscriptions/schedule.js';
import {
  includeService,
  Subscription,
} from '../subscriptions/subscription.model.js';
import { SubscriptionsService } from '../subscriptions/subscriptions.service.js';
import type { ConfirmPaymentDto } from './dto/confirm-payment.dto.js';
import type { UpdatePaymentDto } from './dto/update-payment.dto.js';
import { Payment } from './payment.model.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectConnection() private readonly db: Sequelize,
    @InjectModel(Payment) private readonly paymentModel: typeof Payment,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  private owner(userId: number) {
    return {
      model: Subscription,
      where: { userId },
      include: [includeService],
      required: true,
    };
  }

  async list(userId: number, query: PaymentQueryDto) {
    const where: WhereOptions<Payment> = {};
    if (query.currency) where.currency = query.currency;
    if (query.month) where.paidOn = { [Op.between]: [query.month + '-01', monthEnd(query.month)] };
    const { rows: items, count: total } =
      await this.paymentModel.findAndCountAll({
        where,
        include: [this.owner(userId)],
        order: [
          ['paidOn', 'DESC'],
          ['id', 'DESC'],
        ],
        limit: query.limit,
        offset: (query.page - 1) * query.limit,
      });
    return { items, total, page: query.page, limit: query.limit };
  }

  async get(userId: number, id: number) {
    const row = await this.paymentModel.findOne({
      where: { id },
      include: [this.owner(userId)],
    });
    if (!row) throw new NotFoundException('Платёж не найден');
    return row;
  }

  confirm(userId: number, subscriptionId: number, dto: ConfirmPaymentDto) {
    if (dto.paidOn > today())
      throw new BadRequestException('Дата оплаты не может быть в будущем');
    return this.db.transaction(async (transaction) => {
      const sub = await this.subscriptions.findOwned(
        userId,
        subscriptionId,
        transaction,
      );
      if (sub.status !== Status.Active)
        throw new ConflictException(
          'Подтвердить списание можно у активной подписки',
        );
      if (
        !isOccurrence(sub.firstChargeOn, sub.billingPeriod, dto.scheduledOn)
      ) {
        throw new BadRequestException(
          'Плановая дата отсутствует в графике подписки',
        );
      }
      if (
        await this.paymentModel.count({
          where: { subscriptionId, scheduledOn: dto.scheduledOn },
          transaction,
        })
      ) {
        throw new ConflictException('Это списание уже оплачено');
      }
      return this.paymentModel.create(
        {
          subscriptionId,
          scheduledOn: dto.scheduledOn,
          paidOn: dto.paidOn,
          amount: dto.amount ?? sub.amount,
          currency: sub.currency,
        },
        { transaction },
      );
    });
  }

  async update(userId: number, id: number, dto: UpdatePaymentDto) {
    if (dto.paidOn > today())
      throw new BadRequestException('Дата оплаты не может быть в будущем');
    return (await this.get(userId, id)).update(dto);
  }

  async delete(userId: number, id: number) {
    await (await this.get(userId, id)).destroy();
  }
}
