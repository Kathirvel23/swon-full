import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { configureApp } from './bootstrap.js';
import { preferIpv4 } from './common/network.js';

async function bootstrap(): Promise<void> {
  // Provider egress (MSG91) must use the allow-listed IPv4 address — see network.ts.
  preferIpv4();

  const app = await NestFactory.create(AppModule);
  configureApp(app);

  const config = app.get(ConfigService);
  const port = config.get<number>('port') ?? 3000;
  await app.listen(port, '0.0.0.0');
  Logger.log(`SWON API listening on http://0.0.0.0:${port}/api/v1`, 'Bootstrap');
}

void bootstrap();
