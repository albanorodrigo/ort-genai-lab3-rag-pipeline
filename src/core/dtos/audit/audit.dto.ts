import { IsNumber, IsOptional } from 'class-validator';

export class AuditDto {
  @IsOptional()
  @IsNumber()
  createdBy?: string;

  @IsOptional()
  @IsNumber()
  updatedBy?: string;

  @IsOptional()
  @IsNumber()
  deletedBy?: string;
}
