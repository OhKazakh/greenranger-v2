import { describe, expect, it } from 'vitest';
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ForgotPasswordDto } from './password.dto';
import { RegisterDto } from './register.dto';

const registerErrors = (password: string) =>
  validateSync(
    plainToInstance(RegisterDto, { name: 'Aida', email: 'a@b.kz', password }),
  ).length;

describe('password rule', () => {
  it('accepts 8+ characters with a letter and a digit', () => {
    expect(registerErrors('abcdefg1')).toBe(0);
    expect(registerErrors('құпиясөз7')).toBe(0);
  });

  it('rejects short, letters-only, digits-only and too long', () => {
    expect(registerErrors('abc1')).toBeGreaterThan(0);
    expect(registerErrors('abcdefghij')).toBeGreaterThan(0);
    expect(registerErrors('12345678')).toBeGreaterThan(0);
    expect(registerErrors('a1' + 'x'.repeat(71))).toBeGreaterThan(0);
  });
});

describe('forgot password language', () => {
  const errors = (lang?: string) =>
    validateSync(plainToInstance(ForgotPasswordDto, { email: 'a@b.kz', lang }))
      .length;

  it('allows ru, en, kk, ko and no language, nothing else', () => {
    expect([
      errors('ru'),
      errors('en'),
      errors('kk'),
      errors('ko'),
      errors(undefined),
    ]).toEqual([0, 0, 0, 0, 0]);
    expect(errors('de')).toBeGreaterThan(0);
  });
});
