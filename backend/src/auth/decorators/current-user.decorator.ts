import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { User } from '../../users/user.model.js';
import type { SessionRequest } from '../interfaces/session-request.interface.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): User =>
    context.switchToHttp().getRequest<SessionRequest>().user,
);
