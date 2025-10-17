import { DeepPartial, In, SaveOptions } from 'typeorm';
import { IBaseDataAccess } from './base.interface.data-access';
import {
  ConflictException,
  HttpException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { Base } from '../../entities';

export class BaseDataAccess<T extends Base> implements IBaseDataAccess {
  protected repository = null;
  protected entityName = '';

  init(repository, entityName) {
    this.repository = repository;
    this.entityName = entityName;
  }

  async findByEmail(email: string, throwException = true) {
    if (!email) {
      return null;
    }
    return this.findOneBy({ email }, throwException);
  }

  async findOneById(id: string, throwException = true) {
    if (!id) {
      return null;
    }
    return this.findOneBy({ id }, throwException);
  }

  async findAll(options = {}) {
    return this.repository.find({
      order: { createdAt: 'ASC' },
      ...options,
    });
  }

  async findAllActive() {
    return this.repository.find({
      where: { isActive: true },
      order: { createdAt: 'ASC' },
    });
  }

  async findAllWithDeleted() {
    return this.repository.find({
      order: { createdAt: 'ASC' },
      withDeleted: true,
    });
  }

  async findByIds(ids) {
    return this.repository.findByIds(ids, {
      order: { createdAt: 'ASC' },
    });
  }

  async update(id: string, entity: DeepPartial<T>) {
    return this.repository
      .update(id, entity)
      .then(() => null)
      .catch((err) => {
        if (err.errno === 1062) {
          throw new ConflictException('Ya existe un registro con ese valor.');
        } else {
          throw new HttpException(err, HttpStatus.INTERNAL_SERVER_ERROR);
        }
      });
  }

  async remove(entity: Partial<T>, options?: SaveOptions) {
    return this.repository.softRemove(entity, options).then((removed) => removed);
  }

  async recover(entity: Partial<T>, options?: SaveOptions) {
    return this.repository.recover(entity, options).then((entity) => entity);
  }

  async create(entity: DeepPartial<T>) {
    const objEntity = this.repository.create(entity);
    return this.repository
      .save(objEntity)
      .then((savedEntity) => savedEntity)
      .catch((err) => {
        if (err.errno === 1062) {
          throw new ConflictException('Ya existe un registro con ese valor.');
        } else {
          throw new HttpException(err, HttpStatus.INTERNAL_SERVER_ERROR);
        }
      });
  }

  async findOneBy(options: any, throwException = true): Promise<T> {
    return this.repository.findOneBy(options).then((entity: T) => {
      if (!entity) {
        if (throwException) {
          throw new NotFoundException(`No se encontró la entidad ${this.entityName}.`);
        } else {
          return null;
        }
      }
      return entity;
    });
  }

  async findOne(options: any, throwException = true): Promise<T> {
    return this.repository.findOne(options).then((entity: T) => {
      if (!entity) {
        if (throwException) {
          throw new NotFoundException(`No se encontró la entidad ${this.entityName}.`);
        } else {
          return null;
        }
      }
      return entity;
    });
  }

  async findOneByWithDeleted(options: any, throwException = true): Promise<T> {
    return this.repository
      .findOne({ where: options, withDeleted: true })
      .then((entity: T) => {
        if (!entity) {
          if (throwException) {
            throw new NotFoundException(`No se encontró la entidad ${this.entityName}.`);
          } else {
            return null;
          }
        }
        return entity;
      });
  }

  async save(entity: any) {
    return this.repository
      .save(entity)
      .then((savedEntity) => savedEntity)
      .catch((err) => {
        if (err.errno === 1062) {
          throw new ConflictException('Ya existe un registro con ese valor.');
        } else {
          throw new HttpException(err, HttpStatus.INTERNAL_SERVER_ERROR);
        }
      });
  }
}
