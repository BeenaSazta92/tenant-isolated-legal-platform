import { IsBoolean, IsInt, IsNotEmpty,IsOptional } from 'class-validator';

export class UpdateSubscriptionDto {

    @IsOptional()
    @IsNotEmpty()
    name?: string;

    @IsOptional()
    @IsInt()
    max_admins?: number;

    @IsOptional()
    @IsInt()
    max_lawyers?: number;

    @IsOptional()
    @IsInt()
    max_clients?: number;

    @IsOptional()
    @IsInt()
    max_documents_per_user: number;
  
   @IsOptional()
   @IsBoolean()
   is_default?: boolean
}