import * as Entities from 'src/core/models/entities';
//import * as Subscribers from 'src/common/helpers/subscribers';

import { GetSecretValues } from './env-manager.config';
export const AppConfig = async () => {
  const env = await GetSecretValues();
  const entities = [...Object.values(Entities)];
  return {
    environment: env.NODE_ENV,
    instance: env.NODE_APP_INSTANCE,
    app: {
      version: env.APP_VERSION,
    },
    api: {
      port: env.API_PORT,
      secret: env.JWT_SECRET,
      expiresIn: env.JWT_EXPIRES_IN,
      emailSecret: env.JWT_EMAIL_SECRET,
      emailExpiresIn: env.JWT_EMAIL_EXPIRES_IN,
      changePasswordSecret: env.JWT_CHANGE_PASS_SECRET,
      changePasswordExpiresIn: env.JWT_CHANGE_PASS_EXPIRES_IN,
      refreshTokenSecret: env.JWT_REFRESH_SECRET,
      refreshExpiresIn: env.REFRESH_EXPIRES_IN,
    },
    logs: {
      secret: env.LOG_SECRET,
    },
    database: {
      type: env.DB_DIALECT,
      host: env.DB_HOST,
      port: env.DB_PORT || 3306,
      database: env.DB_NAME,
      username: env.DB_USERNAME,
      password: env.DB_PASSWORD,
      //logging: true,
      // entities: [...Object.values(Entities)],
      entities: entities,
      //subscribers: [...Object.values(Subscribers)],
      synchronize: false,
      autoLoadEntities: true,
    },
    cors: {
      origin: env.ALLOWED_ORIGIN?.split(','),
      preflightContinue: false,
      optionsSuccessStatus: 200,
      credentials: true,
    },
    aws: {
      accessKeyId: env.AWS_ACCESS_KEY,
      secretKey: env.AWS_ACCESS_SECRET,
      region: env.AWS_REGION,
      bucketName: env.AWS_BUCKET_NAME,
      bucketUrl: env.AWS_BUCKET_URL,
      preSign: {
        expiresIn: env.AWS_PRE_SIGN_EXPIRES_IN,
      },
    },
    pinecone: {
      api_key: env.PINECONE_API_KEY,
      index: env.PINECONE_INDEX,
    },
    huggingface: {
      api_key: env.HUGGINGFACE_API_KEY,
    },
  };
};
