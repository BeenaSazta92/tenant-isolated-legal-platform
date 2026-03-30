import { IsEmail, IsEnum, IsNotEmpty, MinLength, IsOptional, IsString} from 'class-validator';
import {Role} from '../../../../common/enums/role.enum'

export class CreateUserDto {
    @IsNotEmpty()
    name: string;

    @IsEmail()
    email: string;

    @MinLength(6)
    password: string;

    @IsEnum(Role)
    role: Role;
  
    @IsOptional()
    @IsString()
    firm_id?: string;
}