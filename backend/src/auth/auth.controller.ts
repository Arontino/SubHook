import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { User } from '../users/user.model.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { CredentialsDto } from './dto/credentials.dto.js';

@ApiTags('Авторизация')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @ApiOperation({ summary: 'Регистрация пользователя' })
  @Public()
  @Post('register')
  register(@Body() dto: CredentialsDto) {
    return this.auth.register(dto);
  }

  @ApiOperation({ summary: 'Вход в аккаунт' })
  @Public()
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: CredentialsDto) {
    return this.auth.login(dto);
  }

  @ApiOperation({ summary: 'Установка пароля по одноразовой ссылке' })
  @Public()
  @Post('reset-password')
  @HttpCode(204)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @ApiOperation({ summary: 'Данные текущего пользователя' })
  @ApiBearerAuth()
  @Get('me')
  me(@CurrentUser() user: User) {
    return this.auth.publicUser(user);
  }
}
