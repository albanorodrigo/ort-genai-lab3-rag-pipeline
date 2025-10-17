import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { VersioningType } from '@nestjs/common';

import { AppModule } from './app.module';
import { ENV } from './config/environment';
import { ResponseInterceptor } from './core/interceptors/response.interceptor';
import { AllExceptionsFilter } from './core/exceptions/all.exception-filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const config = app.get(ConfigService);

  const environment = config.get('environment');
  const cors = config.get('cors');
  const port = config.get('api.port');

  app.enableCors(cors);

  if (ENV.development === environment) {
    app.setGlobalPrefix('api');
  }
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.listen(port, () => {
    console.log(`API running on port: ${port}`);
    console.log(`Environment: ${environment}`);
  });
}
bootstrap();