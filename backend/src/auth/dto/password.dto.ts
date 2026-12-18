import { applyDecorators } from '@nestjs/common';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  MaxLength,
} from 'class-validator';

// One rule for registration and password reset. Login does not use it,
// so people with older passwords can still sign in.
const PASSWORD_MESSAGE =
  'Password must be 8 to 72 characters and include a letter and a digit';
export const IsPassword = () =>
  applyDecorators(
    IsString(),
    MinLength(8, { message: PASSWORD_MESSAGE }),
    MaxLength(72, { message: PASSWORD_MESSAGE }),
    Matches(/\p{L}/u, { message: PASSWORD_MESSAGE }),
    Matches(/\d/u, { message: PASSWORD_MESSAGE }),
  );

export const EMAIL_LANGS = ['ru', 'en', 'kk', 'ko'] as const;
export type EmailLang = (typeof EMAIL_LANGS)[number];

export class ForgotPasswordDto {
  @IsEmail()
  email: string;

  // The site language, so the email matches it. Missing means Russian, as before.
  @IsOptional()
  @IsIn(EMAIL_LANGS)
  lang?: EmailLang;
}

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsPassword()
  password: string;
}
