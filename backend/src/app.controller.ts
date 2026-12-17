import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './auth/decorators/public.decorator.js';

@ApiTags('Состояние API')
@Controller('health')
export class AppController {
  @ApiOperation({ summary: 'Проверка запуска сервера' })
  @Public()
  @Get()
  health() {
    return { status: 'ok' };
  }
}
