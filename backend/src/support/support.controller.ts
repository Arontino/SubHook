import { Body, Controller, Get, Header, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { User } from '../users/user.model.js';
import { SupportQueryDto } from './dto/support-query.dto.js';
import { SupportRequestDto } from './dto/support-request.dto.js';
import { SupportService } from './support.service.js';

@ApiTags('Поддержка')
@Controller('support/requests')
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @ApiOperation({ summary: 'Отправка обращения без входа' })
  @Public()
  @Post()
  @HttpCode(204)
  create(@Body() dto: SupportRequestDto) {
    return this.support.create(dto);
  }
}

@ApiTags('Поддержка')
@ApiBearerAuth()
@Roles(Role.Admin)
@Controller('admin/support')
export class SupportAdminController {
  constructor(private readonly support: SupportService) {}

  @Get()
  @ApiOperation({ summary: 'Очередь обращений' })
  list(@Query() query: SupportQueryDto) {
    return this.support.list(query);
  }

  @Patch(':id/close')
  @HttpCode(204)
  @ApiOperation({ summary: 'Закрытие обращения' })
  close(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: User) {
    return this.support.close(id, user.id);
  }

  @Post(':id/password-reset')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Создание одноразовой ссылки по обращению' })
  reset(@Param('id', ParseIntPipe) id: number) {
    return this.support.issueReset(id);
  }
}
