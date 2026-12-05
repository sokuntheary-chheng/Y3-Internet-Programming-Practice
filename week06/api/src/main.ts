import 'dotenv/config'; // reads .env into process.env
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Security headers (CSP, nosniff, X-Frame-Options...) and no X-Powered-By
  app.use(helmet());
  // Validate every request body against its DTO class, same options as
  // campus-events: refuse unknown fields instead of dropping them silently.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  // Let the Puong frontend (vite dev server) call this API from the browser
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
