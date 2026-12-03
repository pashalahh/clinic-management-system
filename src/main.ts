import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { TransformResponseInterceptor } from './interceptors/transform-response/transform-response.interceptor.js';
import { QueryFailedFilter } from './filters/query-failed.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalInterceptors(new TransformResponseInterceptor());

  // Error database (duplikat, relasi, constraint) dipetakan ke 409/400, bukan 500
  app.useGlobalFilters(new QueryFailedFilter());

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
