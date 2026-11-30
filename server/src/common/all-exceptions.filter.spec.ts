import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { toHttpException } from './all-exceptions.filter';

const queryError = (code: string): QueryFailedError =>
  new QueryFailedError(
    'INSERT ...',
    [],
    Object.assign(new Error('duplicate key value violates "secret_table"'), { code }),
  );

describe('toHttpException', () => {
  it('passes HTTP exceptions through', () => {
    const exception = new NotFoundException('Bot not found');
    expect(toHttpException(exception)).toBe(exception);
  });

  it.each([
    ['23505', ConflictException],
    ['23503', BadRequestException],
    ['22P02', BadRequestException],
  ])('maps Postgres error %s to %s', (code, exception) => {
    expect(toHttpException(queryError(code))).toBeInstanceOf(exception);
  });

  it('hides details of unknown errors', () => {
    const exception = toHttpException(queryError('XX000'));

    expect(exception).toBeInstanceOf(InternalServerErrorException);
    expect(JSON.stringify(exception.getResponse())).not.toContain('secret_table');
    expect(toHttpException(new Error('boom'))).toBeInstanceOf(InternalServerErrorException);
  });
});
