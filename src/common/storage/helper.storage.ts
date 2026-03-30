// storage.helper.ts
import { ConfigService } from '@nestjs/config';
import { diskStorage } from 'multer';
import multerS3 from 'multer-s3';
import { S3Client } from '@aws-sdk/client-s3';

export const getStorage = (configService: ConfigService) => {
  if (configService.get<string>('STORAGE_TYPE') === 'aws') {
    const s3 = new S3Client({
      region: configService.get<string>('AWS_REGION')!,
      credentials: {
        accessKeyId: configService.get<string>('AWS_ACCESS_KEY_ID')!,
        secretAccessKey: configService.get<string>('AWS_SECRET_ACCESS_KEY')!,
      },
    });

    return multerS3({
      s3,
      bucket: configService.get<string>('AWS_BUCKET_NAME')!,
      acl: 'private',
      key: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
      },
    });
  }

  // fallback to local storage
  return diskStorage({
    destination: './uploads',
    filename: (req, file, cb) => {
      cb(null, Date.now() + '-' + file.originalname);
    },
  });
};