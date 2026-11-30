import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { envSchema } from './env';
import { buildTypeOrmOptions } from './typeorm';

if (existsSync('.env')) {
  process.loadEnvFile();
}

const env = envSchema.pick({ DATABASE_URL: true }).parse(process.env);

export default new DataSource(buildTypeOrmOptions(env));
