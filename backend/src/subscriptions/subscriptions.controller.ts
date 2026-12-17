import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiExtraModels, ApiOperation, ApiTags, getSchemaPath } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { User } from '../users/user.model.js';
import { logoSizeLimit } from '../common/logo-storage.js';
import { SubscriptionRequestDto } from './dto/subscription-request.dto.js';
import { SubscriptionQueryDto } from './dto/subscription-query.dto.js';
import { SubscriptionStatusDto } from './dto/subscription-status.dto.js';
import { SubscriptionWithServiceDto } from './dto/subscription-with-service.dto.js';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto.js';
import { SubscriptionsService } from './subscriptions.service.js';

@ApiTags('Подписки')
@ApiBearerAuth()
@ApiExtraModels(SubscriptionRequestDto, SubscriptionWithServiceDto)
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @ApiOperation({ summary: 'Список подписок с поиском и фильтрами' })
  @Get()
  list(@CurrentUser() user: User, @Query() query: SubscriptionQueryDto) {
    return this.subscriptions.list(user.id, query);
  }

  @ApiOperation({ summary: 'Подписка по идентификатору' })
  @Get(':id')
  get(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptions.get(user.id, id);
  }

  @ApiOperation({ summary: 'Добавление подписки на существующий сервис' })
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: logoSizeLimit, files: 1, fields: 10 } }))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({ schema: { allOf: [{ $ref: getSchemaPath(SubscriptionRequestDto) }, { properties: { file: { type: 'string', format: 'binary' } } }] } })
  create(@CurrentUser() user: User, @Body() dto: SubscriptionRequestDto, @UploadedFile() file?: Express.Multer.File) {
    return this.subscriptions.create(user.id, dto, file);
  }

  @Post('with-service')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: logoSizeLimit, files: 1, fields: 10 } }))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({ schema: { allOf: [{ $ref: getSchemaPath(SubscriptionWithServiceDto) }, { properties: { file: { type: 'string', format: 'binary' } } }] } })
  @ApiOperation({
    summary:
      'Добавить подписку с новым сервисом и существующей или новой категорией',
  })
  createWithService(
    @CurrentUser() user: User,
    @Body() dto: SubscriptionWithServiceDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.subscriptions.createWithService(user.id, dto, file);
  }

  @ApiOperation({ summary: 'Редактирование подписки' })
  @Patch(':id')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: logoSizeLimit, files: 1, fields: 12 } }))
  @ApiConsumes('application/json', 'multipart/form-data')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSubscriptionDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.subscriptions.update(user.id, id, dto, file);
  }

  @ApiOperation({ summary: 'Изменение статуса подписки' })
  @Patch(':id/status')
  status(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubscriptionStatusDto,
  ) {
    return this.subscriptions.status(user.id, id, dto.status);
  }

  @ApiOperation({ summary: 'Удаление подписки без платежей' })
  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.subscriptions.delete(user.id, id);
  }
}
