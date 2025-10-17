import { Base } from './base.entity';
import {
  Column,
  Entity,
} from 'typeorm';

@Entity({
  name: 'audits'
})
export default class Audit extends Base {
  @Column()
  ip: string;

  @Column()
  clientType: string;
  
  @Column()
  clientName: string;

  @Column()
  clientVersion: string;

  @Column()
  osName: string;

  @Column()
  osVersion: string;

  @Column()
  deviceType: string;

  @Column()
  deviceBrand: string;
  
}
