import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  BaseEntity
} from 'typeorm';



export abstract class Base extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    nullable: true,
    select: false
  })
  createdBy?: number;

  @Column({
    nullable: true,
    default: 1,
    select: false
  })
  updatedBy?: number;

  @CreateDateColumn({
    type: Date,
    nullable: false,
    default: null,
    select: true
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: Date,
    nullable: true,
    default: null,
    select: false
  })
  updatedAt?: Date;
  
  @DeleteDateColumn({
    type: Date,
    nullable: true,
    default: null,
    select: false,
  })
  deletedAt?: Date;
}