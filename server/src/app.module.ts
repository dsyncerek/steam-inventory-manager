import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { Env, validateEnv } from './config/env';
import { buildTypeOrmOptions } from './config/typeorm';
import { HealthController } from './health/health.controller';
import { AuthModule } from './modules/auth/auth.module';
import { BotModule } from './modules/bot/bot.module';
import { DemoModule } from './modules/demo/demo.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { ItemModule } from './modules/item/item.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        ...buildTypeOrmOptions({ DATABASE_URL: config.get('DATABASE_URL', { infer: true }) }),
        migrationsRun: true,
      }),
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '../../client/dist/browser'),
      exclude: ['/api/{*path}'],
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    UserModule,
    BotModule,
    InventoryModule,
    ItemModule,
    DemoModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
