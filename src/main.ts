import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe,VersioningType } from '@nestjs/common';
import { API_VERSION } from './common/constants/api_version';
import { ExceptionHandler } from './common/exception/exception.handel';
import cookieParser from 'cookie-parser';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, // strips extra properties
    forbidNonWhitelisted: true, // throws error if extra props are sent
  }));
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: API_VERSION.V1,
  });
  app.use(cookieParser()); 

  //app.useGlobalFilters(new ExceptionHandler());
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
