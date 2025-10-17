import { Expose, Transform } from 'class-transformer';
import { IsOptional } from 'class-validator';

export class BasePaginationQueryDto {
  @Expose()
  @IsOptional()
  page: number;

  @Expose()
  @IsOptional()
  limit: number;

  @Expose()
  @IsOptional()
  search: string;

  @Expose()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'null' && value === '') return [];
    if (typeof value === 'string') {
      return value.split(',');
    }
    if (typeof value === 'object') {
      return value;
    }
    return [];
  })
  state: string[];
}
