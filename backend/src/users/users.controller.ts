import { Body, Controller, Get, Header, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { BlockUserDto } from './dto/block-user.dto.js';
import { ChangeRoleDto } from './dto/change-role.dto.js';
import { UserSearchDto } from './dto/user-search.dto.js';
import { User } from './user.model.js';
import { UsersService } from './users.service.js';

@ApiTags('Администрирование')
@ApiBearerAuth()
@Roles(Role.Admin)
@Controller('admin/users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @ApiOperation({ summary: 'Поиск пользователей' })
  @Get()
  list(@Query() query: UserSearchDto) {
    return this.users.list(query);
  }

  @ApiOperation({ summary: 'Блокировка или разблокировка аккаунта' })
  @Patch(':id/block')
  block(@Param('id', ParseIntPipe) id: number, @Body() dto: BlockUserDto) {
    return this.users.block(id, dto.blocked);
  }

  @ApiOperation({ summary: 'Назначение роли' })
  @Patch(':id/role')
  @HttpCode(204)
  changeRole(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: User, @Body() dto: ChangeRoleDto) {
    return this.users.changeRole(id, actor.id, dto.role);
  }

  @ApiOperation({ summary: 'Принудительный выход со всех устройств' })
  @Post(':id/revoke-sessions')
  @HttpCode(204)
  revoke(@Param('id', ParseIntPipe) id: number) {
    return this.users.revokeSessions(id);
  }

  @ApiOperation({ summary: 'Создание одноразовой ссылки восстановления' })
  @Post(':id/password-reset')
  @Header('Cache-Control', 'no-store')
  reset(@Param('id', ParseIntPipe) id: number) {
    return this.users.issueReset(id);
  }
}
