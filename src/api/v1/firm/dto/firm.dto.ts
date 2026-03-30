import { IsNotEmpty,IsOptional,IsInt, IsBoolean, IsString } from 'class-validator';

export class CreateFirmDto {
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  subscription_id?: string;

  @IsOptional()
  @IsBoolean()
  status?: boolean
}