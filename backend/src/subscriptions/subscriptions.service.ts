import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Transaction, type WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { CategoryService } from '../category/category.service.js';
import { Status } from '../common/enums/subscription-status.enum.js';
import { Payment } from '../payments/payment.model.js';
import { ServicesService } from '../service/service.service.js';
import { withStoredLogo } from '../common/logo-storage.js';
import type { SubscriptionRequestDto } from './dto/subscription-request.dto.js';
import type { SubscriptionQueryDto } from './dto/subscription-query.dto.js';
import type { SubscriptionWithServiceDto } from './dto/subscription-with-service.dto.js';
import type { UpdateSubscriptionDto } from './dto/update-subscription.dto.js';
import { unpaidOccurrences } from './schedule.js';
import { includeService, Subscription } from './subscription.model.js';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectConnection() private readonly db: Sequelize,
    @InjectModel(Subscription)
    private readonly subscriptionModel: typeof Subscription,
    @InjectModel(Payment) private readonly paymentModel: typeof Payment,
    private readonly categories: CategoryService,
    private readonly services: ServicesService,
  ) {}

  async list(userId: number, query: SubscriptionQueryDto) {
    const where: WhereOptions = { userId };
    const serviceWhere: WhereOptions = {};
    if (query.status) where.status = query.status;
    if (query.categoryId) serviceWhere.categoryId = query.categoryId;
    if (query.q)
      serviceWhere.name = {
        [Op.iLike]: '%' + query.q.replace(/[\\%_]/g, '\\$&') + '%',
      };
    if (query.sort === 'due') return this.listByDueDate(where, serviceWhere, query);
    const { rows: items, count: total } =
      await this.subscriptionModel.findAndCountAll({
        where,
        include: [{ ...includeService, where: serviceWhere, required: true }],
        order: [['id', 'DESC']],
        limit: query.limit,
        offset: (query.page - 1) * query.limit,
      });
    return { items, total, page: query.page, limit: query.limit };
  }

  private listByDueDate(where: WhereOptions, serviceWhere: WhereOptions, query: SubscriptionQueryDto) {
    return this.db.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (transaction) => {
        const subscriptions = await this.subscriptionModel.findAll({
          where,
          include: [{ ...includeService, where: serviceWhere, required: true }],
          transaction,
        });
        const activeIds = subscriptions.filter(row => row.status === Status.Active).map(row => row.id);
        const payments = activeIds.length
          ? await this.paymentModel.findAll({
              attributes: ['subscriptionId', 'scheduledOn'],
              where: { subscriptionId: activeIds },
              transaction,
            })
          : [];
        const paid = new Set(payments.map(row => [row.subscriptionId, row.scheduledOn].join('/')));
        const ordered = subscriptions.map(subscription => {
          const { firstChargeOn, billingPeriod, id, status } = subscription;
          const next = status === Status.Active
            ? unpaidOccurrences(firstChargeOn, billingPeriod, date => paid.has([id, date].join('/'))).next()
            : null;
          return { subscription, nextChargeOn: next && !next.done ? next.value : null };
        });
        ordered.sort((a, b) =>
          Number(a.nextChargeOn === null) - Number(b.nextChargeOn === null) ||
          (a.nextChargeOn ?? '').localeCompare(b.nextChargeOn ?? '') ||
          b.subscription.id - a.subscription.id,
        );
        const offset = (query.page - 1) * query.limit;
        const items = ordered.slice(offset, offset + query.limit).map(({ subscription, nextChargeOn }) => ({
          ...subscription.toJSON(),
          nextChargeOn,
        }));
        return { items, total: ordered.length, page: query.page, limit: query.limit };
      },
    );
  }

  async get(userId: number, id: number) {
    const row = await this.subscriptionModel.findOne({
      where: { id, userId },
      include: [includeService],
    });
    if (!row) throw new NotFoundException('Подписка не найдена');
    return row;
  }

  async findOwned(userId: number, id: number, transaction?: Transaction) {
    const row = await this.subscriptionModel.findOne({
      where: { id, userId },
      transaction,
      lock: transaction?.LOCK.UPDATE,
    });
    if (!row) throw new NotFoundException('Подписка не найдена');
    return row;
  }

  create(userId: number, dto: SubscriptionRequestDto, file?: Express.Multer.File) {
    const { website, ...fields } = dto;
    return withStoredLogo(this.db, file, (logo) => this.db.transaction(async (transaction) => {
      const previousLogo = await this.services.updateActiveDetails(userId, dto.serviceId, website, logo, transaction);
      const value = await this.subscriptionModel.create(
        { ...fields, userId, status: Status.Active },
        { transaction },
      );
      return { value, previousLogo };
    }));
  }

  createWithService(userId: number, dto: SubscriptionWithServiceDto, file?: Express.Multer.File) {
    const { serviceName, categoryId, categoryName, website, ...fields } = dto;
    return withStoredLogo(this.db, file, (logo) => this.db.transaction(async (transaction) => {
      let selectedCategoryId: number;
      if (categoryId !== undefined && categoryName === undefined) {
        selectedCategoryId = categoryId;
      } else if (categoryName !== undefined && categoryId === undefined) {
        const category = await this.categories.create(
          userId,
          { name: categoryName },
          transaction,
        );
        selectedCategoryId = category.id;
      } else {
        throw new BadRequestException(
          'Выберите существующую категорию или введите название новой',
        );
      }

      const service = await this.services.create(
        userId,
        { name: serviceName, categoryId: selectedCategoryId, website },
        transaction,
        logo,
      );
      const value = await this.subscriptionModel.create(
        { ...fields, userId, serviceId: service.id, status: Status.Active },
        { transaction },
      );
      return { value };
    }));
  }

  update(userId: number, id: number, input: UpdateSubscriptionDto, file?: Express.Multer.File) {
    const { serviceName, categoryId, categoryName, website, ...dto } = input;
    if (categoryId !== undefined && categoryName !== undefined) {
      throw new BadRequestException('Выберите одну категорию');
    }
    return withStoredLogo(this.db, file, logo => this.db.transaction(async transaction => {
      const row = await this.findOwned(userId, id, transaction);
      const newService =
        dto.serviceId !== undefined && dto.serviceId !== row.serviceId;
      const newPeriod =
        dto.billingPeriod !== undefined &&
        dto.billingPeriod !== row.billingPeriod;
      const newDate =
        dto.firstChargeOn !== undefined &&
        dto.firstChargeOn !== row.firstChargeOn;
      if (
        (newService || newPeriod || newDate) &&
        (await this.paymentModel.count({
          where: { subscriptionId: id },
          transaction,
        }))
      ) {
        throw new ConflictException(
          'После первой оплаты нельзя менять сервис, период и дату первого списания',
        );
      }
      if (newService)
        await this.services.requireActive(userId, dto.serviceId!, transaction);
      const serviceId = dto.serviceId ?? row.serviceId;
      const category = categoryName
        ? (await this.categories.create(userId, { name: categoryName }, transaction)).id
        : categoryId;
      if (serviceName !== undefined || category !== undefined) {
        const service = await this.services.get(userId, serviceId, transaction);
        if (category !== undefined && service.categoryId !== category) {
          await this.categories.requireActive(userId, category, transaction);
        }
        await service.update({ name: serviceName, categoryId: category }, { transaction });
      }
      const previousLogo = logo || website !== undefined
        ? await this.services.updateActiveDetails(userId, serviceId, website, logo, transaction)
        : null;
      const value = await row.update(dto, { transaction });
      return { value, previousLogo };
    }));
  }

  status(userId: number, id: number, status: Status) {
    return this.db.transaction(async (transaction) => {
      const row = await this.findOwned(userId, id, transaction);
      if (row.status === Status.Cancelled && status !== Status.Cancelled) {
        throw new ConflictException(
          'Отменённая подписка закрыта. Создайте новую подписку',
        );
      }
      return row.update({ status }, { transaction });
    });
  }

  delete(userId: number, id: number) {
    return this.db.transaction(async (transaction) => {
      const row = await this.findOwned(userId, id, transaction);
      if (
        await this.paymentModel.count({
          where: { subscriptionId: id },
          transaction,
        })
      ) {
        throw new ConflictException(
          'У подписки есть история платежей. Её можно отменить',
        );
      }
      await row.destroy({ transaction });
    });
  }
}
