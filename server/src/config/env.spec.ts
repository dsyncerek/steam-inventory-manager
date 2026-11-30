import { describe, expect, it } from 'vitest';
import { validateEnv } from './env';

const required = {
  APP_URL: 'https://example.com/',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/db',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('applies defaults and normalizes values', () => {
    expect(validateEnv(required)).toEqual({
      ...required,
      APP_URL: 'https://example.com',
      NODE_ENV: 'development',
      PORT: 3000,
      JWT_EXPIRES_IN: 604800,
      DEMO_MODE: false,
    });
  });

  it.each([
    ['true', true],
    ['1', true],
    ['false', false],
    ['0', false],
    ['', false],
  ])('parses DEMO_MODE=%j from the raw string as %s', (value, expected) => {
    expect(validateEnv({ ...required, DEMO_MODE: value }).DEMO_MODE).toBe(expected);
  });

  it('coerces numeric variables', () => {
    expect(validateEnv({ ...required, PORT: '8080', JWT_EXPIRES_IN: '60' })).toMatchObject({
      PORT: 8080,
      JWT_EXPIRES_IN: 60,
    });
  });

  it('rejects missing and invalid variables with a readable message', () => {
    const invalid = { ...required, JWT_SECRET: 'short', DATABASE_URL: undefined, DEMO_MODE: 'yes' };

    expect(() => validateEnv(invalid)).toThrow('Invalid environment variables');
    expect(() => validateEnv(invalid)).toThrow('JWT_SECRET must be at least 32 characters long');
    expect(() => validateEnv(invalid)).toThrow('→ at DATABASE_URL');
    expect(() => validateEnv(invalid)).toThrow('→ at DEMO_MODE');
  });
});
