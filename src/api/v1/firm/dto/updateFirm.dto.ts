import { IsNotEmpty,IsOptional,IsInt, IsBoolean, IsString } from 'class-validator';

export class UpdateFirmDto {
  @IsOptional()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  subscription_id?: string;

  @IsOptional()
  @IsBoolean()
  status?: boolean
}