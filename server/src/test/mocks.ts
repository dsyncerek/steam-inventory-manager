import { vi, type Mock } from 'vitest';

const REPOSITORY_METHODS = [
  'find',
  'findBy',
  'findOne',
  'findOneBy',
  'existsBy',
  'insert',
  'update',
  'upsert',
  'save',
  'delete',
] as const;

export type RepositoryMock = Record<(typeof REPOSITORY_METHODS)[number] | 'merge', Mock>;

export function createRepositoryMock(): RepositoryMock {
  const repository = Object.fromEntries(REPOSITORY_METHODS.map(method => [method, vi.fn()])) as RepositoryMock;
  repository.merge = vi.fn((entity: object, data: object) => Object.assign(entity, data));
  return repository;
}

export type EntityManagerMock = Pick<RepositoryMock, 'save' | 'insert' | 'update' | 'upsert' | 'delete'> & {
  createQueryBuilder: Mock;
  queryBuilder: Record<'insert' | 'into' | 'values' | 'orIgnore' | 'execute', Mock>;
};

export function createDataSourceMock(): { transaction: Mock; query: Mock; manager: EntityManagerMock } {
  const queryBuilder = {
    insert: vi.fn(),
    into: vi.fn(),
    values: vi.fn(),
    orIgnore: vi.fn(),
    execute: vi.fn(),
  };

  for (const method of ['insert', 'into', 'values', 'orIgnore'] as const) {
    queryBuilder[method].mockReturnValue(queryBuilder);
  }

  const manager: EntityManagerMock = {
    save: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    createQueryBuilder: vi.fn(() => queryBuilder),
    queryBuilder,
  };

  return {
    manager,
    query: vi.fn(),
    transaction: vi.fn(async (work: (entityManager: EntityManagerMock) => Promise<unknown>) => await work(manager)),
  };
}

export function mockFetchResponse(body: unknown, init: ResponseInit = {}): Response {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  return new Response(payload, { status: 200, ...init });
}
