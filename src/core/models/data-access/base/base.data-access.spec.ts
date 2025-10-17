import { Test, TestingModule } from '@nestjs/testing';

import { Base } from '../../entities';
import { BaseDataAccess } from './base.data-access';

describe('BaseDataAccess', () => {
  let dataAccess: BaseDataAccess<Base>;

  const mockedBaseEntityId1 = 'uuid-1';
  const mockedBaseEntity1 = {
    id: mockedBaseEntityId1,
    isActive: true,
  };
  const mockedBaseEntityId2 = 'uuid-2';
  const mockedBaseEntity2 = {
    id: mockedBaseEntityId2,
    isActive: false,
  };

  const mockedBaseEntityId3 = 'uuid-3';
  const mockedBaseEntity3 = {
    id: mockedBaseEntityId3,
    isActive: false,
    deletedAt: new Date(),
  };

  const mockedBaseRepository = {
    find: async (options: any) => {
      if (options && options.where && options.where.isActive)
        return [mockedBaseEntity1];
      if (options && options.withDeleted)
        return [mockedBaseEntity1, mockedBaseEntity2, mockedBaseEntity3];
      return [mockedBaseEntity1, mockedBaseEntity2];
    },
    update: (id) => {
      if (id === mockedBaseEntityId2) return Promise.reject({ errno: 1062 });
      if (id === mockedBaseEntityId3)
        return Promise.reject('another exception');
      return null;
    },
    softRemove: async (entity) => {
      return { ...entity, isActive: false, deletedAt: new Date() };
    },
    recover: async (entity) => {
      return { ...entity, isActive: true, deletedAt: null };
    },
    create: (entity) => {
      return { ...entity };
    },
    save: (entity) => {
      if (entity.id === mockedBaseEntityId1)
        return Promise.resolve({ ...entity });
      if (entity.id === mockedBaseEntityId2) {
        return Promise.reject({ errno: 1062 });
      }
      if (entity.id === mockedBaseEntityId3)
        return Promise.reject('another exception');
      return null;
    },
    findOneBy: (options: any) => {
      if (options.id === mockedBaseEntityId1) return { ...mockedBaseEntity1 };
      if (options.id === mockedBaseEntityId2) return { ...mockedBaseEntity1 };
      return Promise.resolve(null);
    },
    findOne: (options: any) => {
      if (options.where.id === mockedBaseEntityId1)
        return { ...mockedBaseEntity1 };
      if (options.where.id === mockedBaseEntityId2)
        return { ...mockedBaseEntity1 };
      return Promise.resolve(null);
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BaseDataAccess],
    }).compile();

    dataAccess = module.get<BaseDataAccess<Base>>(BaseDataAccess<Base>);
    dataAccess.init(mockedBaseRepository, 'Base');
  });

  it('should be defined', () => {
    expect(dataAccess).toBeDefined();
  });

  it('findOneById | should return null when no id provided', async () => {
    const response = await dataAccess.findOneById(null);
    expect(response).toBeDefined();
    expect(response).toBeNull();
  });

  it('findAll | should return all records', async () => {
    const response = await dataAccess.findAll();
    expect(response).toBeDefined();
    expect(Array.isArray(response)).toBe(true);
    expect(response.length).toBe(2);
  });

  it('findAllActive | should return all active records', async () => {
    const response = await dataAccess.findAllActive();
    expect(response).toBeDefined();
    expect(Array.isArray(response)).toBe(true);
    expect(response.length).toBe(1);
  });

  it('findAllWithDeleted | should return all records and deleted ones', async () => {
    const response = await dataAccess.findAllWithDeleted();
    expect(response).toBeDefined();
    expect(Array.isArray(response)).toBe(true);
    expect(response.length).toBe(3);
  });

  it('update | should throw an Duplicated Entry exception when updating', async () => {
    const promise = dataAccess.update(mockedBaseEntityId2, {
      id: mockedBaseEntityId2,
    });
    await expect(promise).rejects.toThrowError('Duplicated Entry');
  });

  it('update | should throw an exception when updating', async () => {
    const promise = dataAccess.update(mockedBaseEntityId3, {
      id: mockedBaseEntityId2,
    });
    await expect(promise).rejects.toThrowError('another exception');
  });

  it('remove | should mark entity as removed', async () => {
    const response = await dataAccess.remove(mockedBaseEntity1);
    expect(response).toBeDefined();
    expect(response).toHaveProperty('deletedAt');
    expect(response.deletedAt).toBeTruthy();
  });

  it('recover | should recover removed entity', async () => {
    const response = await dataAccess.recover(mockedBaseEntity3);
    expect(response).toBeDefined();
    expect(response).toHaveProperty('deletedAt');
    expect(response.deletedAt).toBeFalsy();
  });

  it('create | should create new entity', async () => {
    const response = await dataAccess.create(mockedBaseEntity1);
    expect(response).toBeDefined();
    expect(response).toHaveProperty('id', mockedBaseEntityId1);
  });

  it('create | should fail creating duplicated record with Duplicated Entry message', async () => {
    const promise = dataAccess.create(mockedBaseEntity2);
    await expect(promise).rejects.toThrowError('Duplicated Entry');
  });

  it('create | should fail creating record with another exception.', async () => {
    const promise = dataAccess.create(mockedBaseEntity3);
    await expect(promise).rejects.toThrowError('another exception');
  });

  it('findOneBy | should return null when record not found', async () => {
    const response = await dataAccess.findOneBy({ id: 'nonexistingId' }, false);
    expect(response).toBeDefined();
    expect(response).toBeNull();
  });

  it('findOneBy | should throw exception when record not found', async () => {
    const promise = dataAccess.findOneBy({ id: 'nonexistingId' });
    await expect(promise).rejects.toThrowError('Base not found');
  });

  it('findOneByWithDeleted | should return null when record not found', async () => {
    const response = await dataAccess.findOneByWithDeleted(
      { id: 'nonexistingId' },
      false,
    );
    expect(response).toBeDefined();
    expect(response).toBeNull();
  });

  it('findOneByWithDeleted | should throw exception when record not found', async () => {
    const promise = dataAccess.findOneByWithDeleted({ id: 'nonexistingId' });
    await expect(promise).rejects.toThrowError('Base not found');
  });
});
