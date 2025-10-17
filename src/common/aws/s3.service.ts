import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { S3 } from 'aws-sdk';
import * as Crypto from 'crypto';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class S3Service {
  s3: S3;
  bucket: string;
  client: S3Client;

  constructor(private configService: ConfigService) {
    this.bucket = this.configService.get('aws.bucketName');
    this.s3 = new S3({
      region: this.configService.get('aws.region'),
      credentials: {
        accessKeyId: this.configService.get('aws.accessKeyId'),
        secretAccessKey: this.configService.get('aws.secretKey'),
      },
    });
    this.client = new S3Client({
      region: this.configService.get('aws.region'),
      credentials: {
        accessKeyId: this.configService.get('aws.accessKeyId'),
        secretAccessKey: this.configService.get('aws.secretKey'),
      },
    });
  }

  /**
   * Upload a file to an AWS S3 bucket.
   * @param param File
   * @returns File location.
   */
  async upload(
    { buffer, mimetype }: Express.Multer.File,
    prefix: string = null,
    extension = null,
  ): Promise<string> {
    prefix = !prefix ? '' : `${prefix}/`;
    return new Promise((resolve, reject) => {
      const key = extension
        ? `${prefix}${Crypto.randomUUID()}${extension}`
        : `${prefix}${Crypto.randomUUID()}`;
      this.s3.upload(
        {
          Bucket: this.bucket,
          Key: key,
          Body: buffer,
          ContentType: mimetype,
        },
        (error: Error, data) => {
          if (error || !data) {
            reject(error.message);
          } else {
            const fileName = `${data.Key}`;
            resolve(fileName);
          }
        },
      );
    });
  }

  /**
   *
   * Get a presigned URL to download a file from an AWS S3 bucket.
   *
   * @param path
   * @param bucketName
   * @param expiresIn
   * @returns
   */
  async generatePresignedUrl(
    path: string,
    bucketName = this.bucket,
    expiresIn = 300,
  ) {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: path,
    });
    let url = '';
    const configuredExpiration = this.configService.get(
      'aws.preSign.expiresIn',
    );
    if (configuredExpiration && configuredExpiration > 0) {
      expiresIn = configuredExpiration;
    }
    try {
      url = await getSignedUrl(this.client, command, {
        expiresIn,
      });
    } catch (error) {
      console.log('error: ', error);
    }
    return url;
  }

  async delete(path: string) {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return new Promise((resolve, reject) => {
      this.s3.deleteObject(
        {
          Bucket: this.bucket,
          Key: path,
        },
        (error: Error, data) => {
          if (error || !data) {
            reject(error.message);
          } else {
            resolve(data);
          }
        },
      );
    });
  }

  async download(path: string): Promise<Buffer> {
    if (!path) return null;
    if (path.startsWith('http')) return null;
    return new Promise((resolve, reject) => {
      this.s3.getObject(
        {
          Bucket: this.bucket,
          Key: path,
        },
        (error: Error, data) => {
          if (error || !data) {
            reject(error.message);
          } else {
            resolve(data.Body as Buffer);
          }
        },
      );
    });
  }
}
