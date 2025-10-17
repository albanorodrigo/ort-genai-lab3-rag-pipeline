import { validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { ENV, Environment } from './environment';
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from '@aws-sdk/client-secrets-manager';

export const GetSecretValues = async () => {
  const environment = process.env.NODE_ENV;
  if (environment == ENV.development) {
    return Validate(process.env);
  }
  const client = new SecretsManagerClient({
    region: process.env.AWS_REGION,
  });
  const result = await client.send(
    new GetSecretValueCommand({
      SecretId: process.env.AWS_SECRETS_MANAGER,
    }),
  );
  const data = JSON.parse(result.SecretString);
  return Validate({
    NODE_ENV: environment,
    ...data,
  });
};

const Validate = (data: Record<string, unknown>) => {
  const config = plainToInstance(Environment, data, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(config, {
    skipMissingProperties: false,
  });
  if (!!errors.length) {
    throw new Error(errors.toString());
  }
  return config;
};
