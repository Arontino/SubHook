import 'reflect-metadata';
import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { ApiErrorFilter } from './common/filters/api-error.filter.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.WEB_ORIGIN || 'http://localhost:5173' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiErrorFilter());
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app
    .getHttpAdapter()
    .getInstance()
    .use(
      (
        _req: unknown,
        res: { setHeader(name: string, value: string): void },
        next: () => void,
      ) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        next();
      },
    );
  app.useStaticAssets(resolve(__dirname, '../../frontend/dist'));
  const options = new DocumentBuilder()
    .setTitle('SubHook — учёт подписок')
    .setDescription('REST API курсового проекта')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    SwaggerModule.createDocument(app, options),
  );
  app.enableShutdownHooks();
  await app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || '127.0.0.1',
  );
  console.log('SubHook — ' + await app.getUrl());
}

void bootstrap();
