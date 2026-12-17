import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import { literal, Op } from 'sequelize';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import { Role } from '../common/enums/role.enum.js';
import { User } from '../users/user.model.js';
import type { CredentialsDto } from './dto/credentials.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    @InjectModel(User) private readonly userModel: typeof User,
  ) {}

  publicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      blockedAt: user.blockedAt,
    };
  }

  private async session(user: User) {
    return {
      access_token: await this.jwt.signAsync({ sub: user.id, version: user.sessionVersion ?? 0 }),
      user: this.publicUser(user),
    };
  }

  async register(dto: CredentialsDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException(
        'Пароль должен занимать не более 72 байтов',
      );
    }
    const user = await this.userModel.create({
      email: dto.email.toLowerCase(),
      passwordHash: await bcrypt.hash(dto.password, 10),
      role: Role.User,
    });
    return this.session(user);
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException('Пароль должен занимать не более 72 байтов');
    }
    const resetDigest = createHash('sha256').update(dto.token).digest('hex');
    const where = { resetDigest, resetExpiresAt: { [Op.gt]: literal('now()') }, blockedAt: null };
    if (!await this.userModel.findOne({ where, attributes: ['id'] })) {
      throw new BadRequestException('Ссылка недействительна или истекла');
    }
    const [updated] = await this.userModel.update({
      passwordHash: await bcrypt.hash(dto.password, 10),
      resetDigest: null,
      resetExpiresAt: null,
      sessionVersion: literal('session_version + 1'),
    }, {
      where,
    });
    if (!updated) throw new BadRequestException('Ссылка недействительна или истекла');
  }

  async login(dto: CredentialsDto) {
    const user = await this.userModel
      .unscoped()
      .findOne({ where: { email: dto.email.toLowerCase() } });
    if (
      !user ||
      Buffer.byteLength(dto.password, 'utf8') > 72 ||
      !(await bcrypt.compare(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Неверный email или пароль');
    }
    if (user.blockedAt)
      throw new ForbiddenException('Аккаунт заблокирован администратором');
    return this.session(user);
  }
}
