import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ForeignKeyConstraintError, UniqueConstraintError } from 'sequelize';

const validationNames: Record<string, string> = {
  page: 'страница',
  limit: 'размер страницы',
  firstChargeOn: 'дата первого списания',
  scheduledOn: 'плановая дата',
  paidOn: 'дата оплаты',
  amount: 'сумма',
  name: 'название',
  serviceId: 'сервис',
  categoryId: 'категория',
  serviceName: 'название сервиса',
  categoryName: 'название категории',
  currency: 'валюта',
  billingPeriod: 'период',
  status: 'статус',
  archived: 'признак архивации',
  blocked: 'признак блокировки',
  month: 'месяц',
  q: 'поисковый запрос',
  email: 'email',
  password: 'пароль',
};

function describe(message: string) {
  if (message === 'Validation failed (numeric string is expected)')
    return 'Некорректный идентификатор';
  const extra = /^property (.+) should not exist$/.exec(message);
  if (extra) return 'Недопустимое поле: ' + extra[1];
  const field = message.split(' ')[0];
  return validationNames[field]
    ? 'Проверьте поле «' + validationNames[field] + '»'
    : message;
}

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Внутренняя ошибка сервера';
    if (error instanceof HttpException) {
      statusCode = error.getStatus();
      const response = error.getResponse();
      const detail =
        typeof response === 'string'
          ? response
          : (response as { message?: string | string[] }).message;
      if (Array.isArray(detail))
        message = [...new Set(detail.map(describe))].join('. ');
      else if (detail) message = describe(detail);
      if (statusCode === 413) message = 'Размер файла превышает 2 МБ';
    } else if (error instanceof UniqueConstraintError) {
      statusCode = 409;
      if ('email' in error.fields) message = 'Этот email уже зарегистрирован';
      else message = 'Запись с таким названием или датой уже существует';
    } else if (error instanceof ForeignKeyConstraintError) {
      statusCode = 409;
      message = 'Операция невозможна из-за связанных записей';
    } else {
      this.logger.error(error instanceof Error ? error.stack : String(error));
    }
    res.status(statusCode).json({ statusCode, message });
  }
}
