// src/common/utils/file-filter.util.ts
import { BadRequestException } from '@nestjs/common';

export const fileFilter = (req: any, file: Express.Multer.File, cb: Function) => {
  if (!file.originalname.match(/\.(pdf|docx)$/)) {
    return cb(new BadRequestException('Only PDF and DOCX files are allowed'), false);
  }
  cb(null, true);
};