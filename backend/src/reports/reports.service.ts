import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { analyticsQuery, type AnalyticsTotals } from './analytics.query.js';
import type { Currency } from '../common/enums/currency.enum.js';
import { Status } from '../common/enums/subscription-status.enum.js';
import { Payment } from '../payments/payment.model.js';
import {
  addDays,
  monthEnd,
  today,
  unpaidOccurrences,
} from '../subscriptions/schedule.js';
import {
  includeService,
  Subscription,
} from '../subscriptions/subscription.model.js';

interface Charge {
  subscriptionId: number;
  service: string;
  scheduledOn: string;
  amount: string;
  currency: Currency;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectConnection() private readonly db: Sequelize,
    @InjectModel(Subscription)
    private readonly subscriptionModel: typeof Subscription,
    @InjectModel(Payment) private readonly paymentModel: typeof Payment,
  ) {}

  async analytics(userId: number, currency: Currency, requestedMonth?: string) {
    const current = today();
    const currentMonth = current.slice(0, 7);
    const month = requestedMonth ?? currentMonth;
    const [totals] = await this.db.query<AnalyticsTotals>(analyticsQuery, {
      replacements: { userId, currency, monthStart: month + '-01' },
      type: QueryTypes.SELECT,
    });
    return { month, currentMonth, today: current, currency, ...totals };
  }

  overview(userId: number, requestedMonth?: string) {
    const current = today();
    const month = requestedMonth ?? current.slice(0, 7);
    const through = addDays(current, 29);

    return this.db.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (transaction) => {
        const spent = await this.db.query<{
          currency: Currency;
          amount: string;
        }>(
          [
            'SELECT p.currency, SUM(p.amount)::text AS amount FROM payments p',
            'JOIN subscriptions s ON s.id = p.subscription_id',
            'WHERE s.user_id = :userId AND p.paid_on BETWEEN :start AND :end',
            'GROUP BY p.currency ORDER BY p.currency',
          ].join(' '),
          {
            replacements: {
              userId,
              start: month + '-01',
              end: monthEnd(month),
            },
            type: QueryTypes.SELECT,
            transaction,
          },
        );

        const subscriptions = await this.subscriptionModel.findAll({
          where: {
            userId,
            status: Status.Active,
            firstChargeOn: { [Op.lte]: through },
          },
          include: [includeService],
          transaction,
        });
        const paid = subscriptions.length
          ? await this.paymentModel.findAll({
              attributes: ['subscriptionId', 'scheduledOn'],
              where: {
                subscriptionId: subscriptions.map((sub) => sub.id),
                scheduledOn: { [Op.lte]: through },
              },
              transaction,
            })
          : [];
        const confirmed = new Set(
          paid.map((item) => [item.subscriptionId, item.scheduledOn].join('/')),
        );
        const overdue: Charge[] = [];
        const upcoming: Charge[] = [];

        for (const sub of subscriptions) {
          let hasOverdue = false;
          const unpaid = unpaidOccurrences(
            sub.firstChargeOn,
            sub.billingPeriod,
            date => confirmed.has([sub.id, date].join('/')),
          );
          for (const date of unpaid) {
            if (date > through) break;
            const charge: Charge = {
              subscriptionId: sub.id,
              service: sub.service?.name ?? '',
              scheduledOn: date,
              amount: sub.amount,
              currency: sub.currency,
            };
            if (date >= current) {
              upcoming.push(charge);
            } else if (!hasOverdue) {
              overdue.push(charge);
              hasOverdue = true;
            }
          }
        }

        const byDate = (a: Charge, b: Charge) =>
          a.scheduledOn.localeCompare(b.scheduledOn) ||
          a.subscriptionId - b.subscriptionId;
        return {
          month,
          today: current,
          through,
          spent,
          overdue: overdue.sort(byDate),
          upcoming: upcoming.sort(byDate),
        };
      },
    );
  }
}
