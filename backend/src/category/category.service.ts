import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { Transaction } from 'sequelize';
import type { ArchiveDto } from '../common/dto/archive.dto.js';
import { Service } from '../service/service.model.js';
import { Category } from './category.model.js';
import type { CategoryDto } from './dto/category.dto.js';

@Injectable()
export class CategoryService {
  constructor(
    @InjectModel(Category) private readonly categoryModel: typeof Category,
    @InjectModel(Service) private readonly serviceModel: typeof Service,
  ) {}

  list(userId: number) {
    return this.categoryModel.findAll({
      where: { userId },
      order: [['name', 'ASC']],
    });
  }

  async get(userId: number, id: number, transaction?: Transaction) {
    const row = await this.categoryModel.findOne({
      where: { id, userId },
      transaction,
      lock: transaction?.LOCK.UPDATE,
    });
    if (!row) throw new NotFoundException('Категория не найдена');
    return row;
  }

  async requireActive(userId: number, id: number, transaction: Transaction) {
    const row = await this.get(userId, id, transaction);
    if (row.archivedAt)
      throw new ConflictException('Выберите активную категорию');
  }

  create(userId: number, dto: CategoryDto, transaction?: Transaction) {
    return this.categoryModel.create({ ...dto, userId }, { transaction });
  }

  async update(userId: number, id: number, dto: CategoryDto) {
    return (await this.get(userId, id)).update({ name: dto.name });
  }

  async archive(userId: number, id: number, dto: ArchiveDto) {
    const row = await this.get(userId, id);
    return row.update({
      archivedAt: dto.archived ? (row.archivedAt ?? new Date()) : null,
    });
  }

  async delete(userId: number, id: number) {
    const row = await this.get(userId, id);
    if (await this.serviceModel.count({ where: { userId, categoryId: id } })) {
      throw new ConflictException(
        'Категория используется. Её можно архивировать',
      );
    }
    await row.destroy();
  }
}
