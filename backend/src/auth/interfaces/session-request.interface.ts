import type { Request } from 'express';
import type { User } from '../../users/user.model.js';

export type SessionRequest = Request & { user: User };
