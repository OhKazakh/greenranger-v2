import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { IsPassword } from './password.dto';

export class RegisterDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @IsEmail()
  email: string;

  @IsPassword()
  password: string;
}
