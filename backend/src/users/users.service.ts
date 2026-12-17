import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { createHash, randomBytes } from 'node:crypto';
import { literal, Op, type Transaction, type WhereOptions } from 'sequelize';
import { Role } from '../common/enums/role.enum.js';
import type { UserSearchDto } from './dto/user-search.dto.js';
import { User } from './user.model.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectConnection() private readonly db: Sequelize,
  ) {}

  async list(query: UserSearchDto) {
    const search = query.q?.trim();
    const where: WhereOptions = {};
    if (search) {
      const id = Number(search);
      if (/^\d+$/.test(search) && id > 0 && id <= 2147483647) {
        where.id = id;
      } else {
        where.email = { [Op.iLike]: '%' + search.replace(/[\\%_]/g, '\\$&') + '%' };
      }
    }
    const { rows, count: total } = await this.userModel.findAndCountAll({
      attributes: ['id', 'email', 'role', 'blockedAt', 'createdAt'],
      where, order: [['id', 'ASC']],
      limit: query.limit, offset: (query.page - 1) * query.limit,
    });
    return { items: rows, total, page: query.page, limit: query.limit };
  }

  private async updateManaged(id: number, fields: Record<string, unknown>, activeOnly = false, transaction?: Transaction) {
    const [count] = await this.userModel.update(fields, {
      where: { id, role: { [Op.ne]: Role.Admin }, ...(activeOnly ? { blockedAt: null } : {}) },
      transaction,
    });
    if (!count) throw new NotFoundException('Управляемый аккаунт не найден');
  }

  async block(id: number, blocked: boolean) {
    await this.updateManaged(id, blocked ? {
      blockedAt: literal('COALESCE(blocked_at, now())'),
      sessionVersion: literal('session_version + 1'),
      resetDigest: null, resetExpiresAt: null,
    } : { blockedAt: null });
    return this.userModel.findByPk(id, { attributes: ['id', 'email', 'role', 'blockedAt', 'createdAt'] });
  }

  async changeRole(id: number, actor: number, role: Role) {
    if (id === actor) throw new ConflictException('Нельзя менять собственную роль');
    await this.db.transaction(async transaction => {
      await this.db.query('SELECT pg_advisory_xact_lock(7284137)', { transaction });
      const current = await this.userModel.findByPk(actor, { transaction });
      if (current?.role !== Role.Admin || current.blockedAt) {
        throw new ConflictException('Права администратора изменились');
      }
      const target = await this.userModel.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!target) throw new NotFoundException('Аккаунт не найден');
      if (role === Role.Admin && target.blockedAt) {
        throw new ConflictException('Сначала разблокируйте аккаунт');
      }
      const [count] = await this.userModel.update({
        role, sessionVersion: literal('session_version + 1'),
        resetDigest: null, resetExpiresAt: null,
      }, { where: { id }, transaction });
      if (!count) throw new NotFoundException('Аккаунт не найден');
    });
  }

  async revokeSessions(id: number) {
    await this.updateManaged(id, {
      sessionVersion: literal('session_version + 1'),
      resetDigest: null, resetExpiresAt: null,
    });
  }

  async issueResetForEmail(email: string, transaction: Transaction) {
    const user = await this.userModel.findOne({ where: { email }, attributes: ['id'], transaction });
    if (!user) throw new NotFoundException('Аккаунт с таким email не найден');
    return this.issueReset(user.id, transaction);
  }

  async issueReset(id: number, transaction?: Transaction) {
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await this.updateManaged(id, {
      resetDigest: createHash('sha256').update(token).digest('hex'),
      resetExpiresAt: expiresAt,
    }, true, transaction);
    return { token, expiresAt };
  }
}
