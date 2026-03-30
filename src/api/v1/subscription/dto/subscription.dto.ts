import { IsBoolean, IsInt, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateSubscriptionDto {
  @IsNotEmpty()
  name: string;

  @IsInt()
  max_admins: number;

  @IsInt()
  max_lawyers: number;

  @IsInt()
  max_clients: number;

  @IsInt()
  max_documents_per_user: number;

  @IsOptional()
  @IsBoolean()
  is_default?:boolean
}