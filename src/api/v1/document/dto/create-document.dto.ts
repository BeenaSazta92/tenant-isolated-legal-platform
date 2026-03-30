import { IsString, IsOptional, MinLength, isString } from 'class-validator';

export class CreateDocumentDto {
  @IsString()
  @MinLength(3)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

}