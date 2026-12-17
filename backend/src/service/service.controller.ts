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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ArchiveDto } from '../common/dto/archive.dto.js';
import { User } from '../users/user.model.js';
import { CreateServiceDto } from './dto/create-service.dto.js';
import { UpdateServiceDto } from './dto/update-service.dto.js';
import { logoSizeLimit } from '../common/logo-storage.js';
import { ServicesService } from './service.service.js';

@ApiTags('Сервисы')
@ApiBearerAuth()
@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @ApiOperation({ summary: 'Список сервисов пользователя' })
  @Get()
  list(@CurrentUser() user: User) {
    return this.services.list(user.id);
  }

  @ApiOperation({ summary: 'Сервис по идентификатору' })
  @Get(':id')
  get(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.services.get(user.id, id);
  }

  @ApiOperation({ summary: 'Создание сервиса' })
  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateServiceDto) {
    return this.services.create(user.id, dto);
  }

  @ApiOperation({ summary: 'Обновление сервиса' })
  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.services.update(user.id, id, dto);
  }

  @ApiOperation({ summary: 'Архивирование или восстановление сервиса' })
  @Patch(':id/archive')
  archive(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ArchiveDto,
  ) {
    return this.services.archive(user.id, id, dto);
  }

  @ApiOperation({ summary: 'Удаление неиспользуемого сервиса' })
  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.services.delete(user.id, id);
  }

  @ApiOperation({ summary: 'Получение логотипа сервиса' })
  @Get(':id/logo')
  @ApiProduces('image/png', 'image/jpeg', 'image/webp')
  logo(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.services.logo(user.id, id);
  }

  @ApiOperation({ summary: 'Загрузка логотипа сервиса' })
  @Post(':id/logo')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: logoSizeLimit, files: 1, fields: 0 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  upload(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.services.upload(user.id, id, file);
  }
}
