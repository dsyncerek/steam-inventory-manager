import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeUser, USER_ID } from '../../test/fixtures';
import { createRepositoryMock, RepositoryMock } from '../../test/mocks';
import { RolesEnum } from '../access-control/roles.enum';
import { UserService } from './user.service';

describe('UserService', () => {
  let repository: RepositoryMock;
  let service: UserService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new UserService(repository as never);
  });

  it('lists users', async () => {
    repository.find.mockResolvedValue([makeUser()]);

    await expect(service.findAll()).resolves.toHaveLength(1);
  });

  it('creates a user only if it does not exist yet', async () => {
    const user = makeUser();
    repository.findOneBy.mockResolvedValue(user);

    await expect(service.findOrCreate(USER_ID)).resolves.toBe(user);
    expect(repository.upsert).toHaveBeenCalledWith(
      { steamId: USER_ID },
      { conflictPaths: ['steamId'], skipUpdateIfNoValuesChanged: true },
    );
  });

  it('throws NotFoundException for a missing user', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(USER_ID)).rejects.toThrow(NotFoundException);
    await expect(service.findOneOrNull(USER_ID)).resolves.toBeNull();
  });

  it('updates roles', async () => {
    repository.findOneBy.mockResolvedValue(makeUser());
    repository.save.mockImplementation((user: unknown) => Promise.resolve(user));

    await expect(service.update(USER_ID, { roles: [RolesEnum.Admin] })).resolves.toMatchObject({
      roles: [RolesEnum.Admin],
    });
  });

  it('removes a user or reports that it does not exist', async () => {
    repository.delete.mockResolvedValueOnce({ affected: 1 }).mockResolvedValueOnce({ affected: 0 });

    await expect(service.remove(USER_ID)).resolves.toBeUndefined();
    await expect(service.remove(USER_ID)).rejects.toThrow(NotFoundException);
  });
});
