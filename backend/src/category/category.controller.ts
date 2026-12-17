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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ArchiveDto } from '../common/dto/archive.dto.js';
import { User } from '../users/user.model.js';
import { CategoryService } from './category.service.js';
import { CategoryDto } from './dto/category.dto.js';

@ApiTags('Категории')
@ApiBearerAuth()
@Controller('categories')
export class CategoryController {
  constructor(private readonly categories: CategoryService) {}

  @ApiOperation({ summary: 'Список категорий пользователя' })
  @Get()
  list(@CurrentUser() user: User) {
    return this.categories.list(user.id);
  }

  @ApiOperation({ summary: 'Категория по идентификатору' })
  @Get(':id')
  get(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.categories.get(user.id, id);
  }

  @ApiOperation({ summary: 'Создание категории' })
  @Post()
  create(@CurrentUser() user: User, @Body() dto: CategoryDto) {
    return this.categories.create(user.id, dto);
  }

  @ApiOperation({ summary: 'Переименование категории' })
  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CategoryDto,
  ) {
    return this.categories.update(user.id, id, dto);
  }

  @ApiOperation({ summary: 'Архивирование или восстановление категории' })
  @Patch(':id/archive')
  archive(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ArchiveDto,
  ) {
    return this.categories.archive(user.id, id, dto);
  }

  @ApiOperation({ summary: 'Удаление неиспользуемой категории' })
  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number) {
    return this.categories.delete(user.id, id);
  }
}
