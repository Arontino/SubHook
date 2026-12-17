import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import type { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Category } from '../category/category.model.js';
import { CategoryService } from '../category/category.service.js';
import { removeUnusedLogo, streamLogo, withStoredLogo, type StoredLogo } from '../common/logo-storage.js';
import type { ArchiveDto } from '../common/dto/archive.dto.js';
import { Subscription } from '../subscriptions/subscription.model.js';
import type { CreateServiceDto } from './dto/create-service.dto.js';
import type { UpdateServiceDto } from './dto/update-service.dto.js';
import { Service } from './service.model.js';

@Injectable()
export class ServicesService {
  constructor(
    @InjectConnection() private readonly db: Sequelize,
    @InjectModel(Service) private readonly serviceModel: typeof Service,
    @InjectModel(Subscription)
    private readonly subscriptionModel: typeof Subscription,
    private readonly categories: CategoryService,
  ) {}

  list(userId: number) {
    return this.serviceModel.findAll({
      where: { userId },
      include: [Category],
      order: [['name', 'ASC']],
    });
  }

  async get(userId: number, id: number, transaction?: Transaction) {
    const row = await this.serviceModel.findOne({
      where: { id, userId },
      transaction,
      lock: transaction?.LOCK.UPDATE,
    });
    if (!row) throw new NotFoundException('Сервис не найден');
    return row;
  }

  async requireActive(userId: number, id: number, transaction: Transaction) {
    const row = await this.get(userId, id, transaction);
    if (row.archivedAt) throw new ConflictException('Выберите активный сервис');
  }

  async create(
    userId: number,
    dto: CreateServiceDto,
    transaction?: Transaction,
    logo?: StoredLogo,
  ): Promise<Service> {
    if (!transaction)
      return this.db.transaction((tx) => this.create(userId, dto, tx, logo));
    await this.categories.requireActive(userId, dto.categoryId, transaction);
    return this.serviceModel.create({ ...dto, ...logo, userId }, { transaction });
  }

  update(userId: number, id: number, dto: UpdateServiceDto) {
    return this.db.transaction(async (transaction) => {
      const row = await this.get(userId, id, transaction);
      if (dto.categoryId !== undefined && dto.categoryId !== row.categoryId) {
        await this.categories.requireActive(
          userId,
          dto.categoryId,
          transaction,
        );
      }
      return row.update(dto, { transaction });
    });
  }

  async archive(userId: number, id: number, dto: ArchiveDto) {
    const row = await this.get(userId, id);
    return row.update({
      archivedAt: dto.archived ? (row.archivedAt ?? new Date()) : null,
    });
  }

  async delete(userId: number, id: number) {
    const filename = await this.db.transaction(async (transaction) => {
      const row = await this.ownedLogo(userId, id, transaction);
      if (!row) throw new NotFoundException('Сервис не найден');
      if (await this.subscriptionModel.count({ where: { userId, serviceId: id }, transaction })) {
        throw new ConflictException('Сервис используется. Его можно архивировать');
      }
      await row.destroy({ transaction });
      return row.logoFile;
    });
    await removeUnusedLogo(this.db, filename);
  }

  private ownedLogo(userId: number, id: number, transaction?: Transaction) {
    return this.serviceModel.unscoped().findOne({
      where: { id, userId },
      attributes: ['id', 'logoMime', 'logoFile', 'archivedAt'],
      transaction,
      lock: transaction?.LOCK.UPDATE,
    });
  }

  async logo(userId: number, id: number) {
    const row = await this.ownedLogo(userId, id);
    return streamLogo(row?.logoFile ?? null, row?.logoMime ?? null, 'Логотип не найден');
  }

  async updateActiveDetails(
    userId: number,
    id: number,
    website: string | null | undefined,
    logo: StoredLogo | undefined,
    transaction: Transaction,
  ) {
    const row = await this.ownedLogo(userId, id, transaction);
    if (!row) throw new NotFoundException('Сервис не найден');
    if (row.archivedAt) throw new ConflictException('Выберите активный сервис');

    const previous = logo ? row.logoFile : null;
    if (website !== undefined || logo) {
      await row.update({ ...(website === undefined ? {} : { website }), ...logo }, { transaction });
    }
    return previous;
  }

  upload(userId: number, id: number, file?: Express.Multer.File) {
    return withStoredLogo(this.db, file, async (logo) => {
      if (!logo) throw new BadRequestException('Выберите изображение размером до 2 МБ');
      return this.db.transaction(async (transaction) => {
        const row = await this.ownedLogo(userId, id, transaction);
        if (!row) throw new NotFoundException('Сервис не найден');
        const previousLogo = row.logoFile;
        await row.update(logo, { transaction });
        return { value: { logoMime: logo.logoMime }, previousLogo };
      });
    });
  }
}
