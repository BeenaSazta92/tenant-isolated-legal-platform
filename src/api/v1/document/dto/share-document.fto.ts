import { IsString, IsEnum } from 'class-validator';

export class ShareDocumentDto {
  @IsString()
  shared_with_user_id: string;

  @IsEnum(['VIEW', 'EDIT'])
  permission: 'VIEW' | 'EDIT';
}