import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import { User } from '../../users/user.model.js';
import { PUBLIC_KEY } from '../decorators/public.decorator.js';
import type { SessionRequest } from '../interfaces/session-request.interface.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    @InjectModel(User) private readonly userModel: typeof User,
  ) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.get<boolean>(PUBLIC_KEY, context.getHandler()))
      return true;
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const token = /^Bearer ([^ ]+)$/i.exec(
      request.headers.authorization ?? '',
    )?.[1];
    if (!token) throw new UnauthorizedException('Войдите в аккаунт');
    let id: number;
    let version: number;
    try {
      const payload = await this.jwt.verifyAsync<{ sub: number; version?: number }>(token, {
        algorithms: ['HS256'],
      });
      id = payload.sub;
      version = payload.version ?? 0;
      if (!Number.isInteger(id)) throw new Error();
    } catch {
      throw new UnauthorizedException('Токен недействителен или истёк');
    }
    const user = await this.userModel.findByPk(id);
    if (!user) throw new UnauthorizedException('Аккаунт не найден');
    if (user.blockedAt)
      throw new ForbiddenException('Аккаунт заблокирован администратором');
    if (user.sessionVersion !== version) throw new UnauthorizedException('Сессия завершена. Войдите снова');
    request.user = user;
    return true;
  }
}
