import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';

export enum ENV {
  development = 'development',
  staging = 'staging',
  production = 'production',
}

export class Environment {
  @IsEnum(ENV)
  NODE_ENV? = ENV.development;

  @IsNumber()
  @Transform(({ value }) => Number(value))
  @IsOptional()
  NODE_APP_INSTANCE? = 0;

  @IsNumber()
  @Transform(({ value }) => Number(value))
  @IsOptional()
  API_PORT? = 3000;

  @IsString()
  @IsOptional()
  DB_DIALECT? = 'mysql';

  @IsString()
  @IsOptional()
  APP_VERSION: string;

  @IsString()
  @IsOptional()
  DB_USERNAME? = 'root';

  @IsString()
  @IsOptional()
  DB_PASSWORD = '';

  @IsString()
  @IsOptional()
  DB_NAME? = 'test';

  @IsString()
  @IsOptional()
  DB_HOST? = '127.0.0.1';

  @IsNumber()
  @Transform(({ value }) => Number(value))
  @IsOptional()
  DB_PORT? = 3306;

  @IsString()
  @IsOptional()
  JWT_SECRET? = '';
  
  @IsString()
  @IsOptional()
  JWT_EXPIRES_IN? = '7d';

  @IsString()
  @IsOptional()
  JWT_EMAIL_SECRET? = '';

  @IsString()
  @IsOptional()
  JWT_EMAIL_EXPIRES_IN? = '60m';

  @IsString()
  @IsOptional()
  REFRESH_EXPIRES_IN? = '30d';

  @IsString()
  @IsOptional()
  JWT_REFRESH_SECRET? = '';

  @IsString()
  @IsOptional()
  JWT_CHANGE_PASS_SECRET? = '';

  @IsString()
  @IsOptional()
  JWT_CHANGE_PASS_EXPIRES_IN? = '60m';

  @IsString()
  @IsOptional()
  ALLOWED_ORIGIN?: string;

  @IsString()
  @IsOptional()
  LOG_SECRET?: string;

  @IsString()
  @IsOptional()
  AWS_REGION? = 'us-east-1';

  @IsString()
  @IsOptional()
  AWS_ACCESS_KEY?: string;

  @IsString()
  @IsOptional()
  AWS_ACCESS_SECRET?: string;

  @IsString()
  @IsOptional()
  AWS_BUCKET_NAME?: string;

  @IsString()
  @IsOptional()
  AWS_BUCKET_URL?: string;

  @IsString()
  @IsOptional()
  FIREBASE_CREDENTIAL_JSON?: string;

  @IsNumber()
  @Transform(({ value }) => Number(value))
  @IsOptional()
  FIREBASE_PARALLEL_LIMIT?: number;

  @IsBoolean()
  @Transform(({ value }) => Boolean(+value))
  @IsOptional()
  SEND_EMAILS? = false;

  @IsBoolean()
  @Transform(({ value }) => Boolean(+value))
  @IsOptional()
  SEND_PUSH? = false;

  @IsBoolean()
  @Transform(({ value }) => Boolean(+value))
  @IsOptional()
  STOP_CRON? = true;

  @IsString()
  @IsOptional()
  EMAILS_WHITE_LIST: string;

  @IsString()
  @IsOptional()
  EMAIL_SMTP_PORT: string;

  @IsString()
  @IsOptional()
  EMAIL_HOST: string;

  @IsString()
  @IsOptional()
  EMAIL_USER: string;

  @IsString()
  @IsOptional()
  EMAIL_PASSWORD: string;

  @IsString()
  @IsOptional()
  EMAIL_TEMPLATES_PATH: string;

  @IsString()
  @IsOptional()
  EMAIL_FROM: string;

  @IsString()
  @Transform(({ value }) => Number(value))
  @IsOptional()
  AWS_PRE_SIGN_EXPIRES_IN: string;

  @IsString()
  @IsOptional()
  PINECONE_API_KEY? = '';

  @IsString()
  @IsOptional()
  PINECONE_INDEX? = 'rag-index';

  @IsString()
  @IsOptional()
  HUGGINGFACE_API_KEY? = '';

}
