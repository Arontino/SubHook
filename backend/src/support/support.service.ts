import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { fn, Op } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { UsersService } from '../users/users.service.js';
import type { SupportQueryDto } from './dto/support-query.dto.js';
import type { SupportRequestDto } from './dto/support-request.dto.js';
import { SupportRequest } from './support-request.model.js';

@Injectable()
export class SupportService {
  constructor(
    @InjectConnection() private readonly db: Sequelize,
    @InjectModel(SupportRequest)
    private readonly requests: typeof SupportRequest,
    private readonly users: UsersService,
  ) {}

  async create(dto: SupportRequestDto) {
    await this.db.query(
      `INSERT INTO support_requests(email, topic, message)
       VALUES (:email, :topic, :message)
       ON CONFLICT (email, topic) WHERE closed_at IS NULL DO NOTHING`,
      { replacements: { email: dto.email.toLowerCase(), topic: dto.topic, message: dto.message || null } },
    );
  }

  async list(query: SupportQueryDto) {
    const { rows, count: total } = await this.requests.findAndCountAll({
      where: { closedAt: query.status === 'open' ? null : { [Op.ne]: null } },
      order: [['id', 'DESC']],
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
    return { items: rows, total, page: query.page, limit: query.limit };
  }

  async close(id: number, actorId: number) {
    const [updated] = await this.requests.update(
      { closedAt: fn('now'), closedBy: actorId },
      { where: { id, closedAt: null } },
    );
    if (!updated) throw new NotFoundException('Открытое обращение не найдено');
  }

  issueReset(id: number) {
    return this.db.transaction(async (transaction) => {
      const request = await this.requests.findOne({
        where: { id, closedAt: null },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!request) throw new NotFoundException('Открытое обращение не найдено');

      return this.users.issueResetForEmail(request.email, transaction);
    });
  }
}
