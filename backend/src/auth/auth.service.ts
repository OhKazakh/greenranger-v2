import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { Resend } from 'resend';
import { PrismaService } from '../prisma/prisma.service';
import { isDuplicate } from '../prisma/is-duplicate';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { EmailLang } from './dto/password.dto';
import { AttemptLimiter } from './attempt-limiter';

const WINDOW_MS = 15 * 60 * 1000;

// One account per address, whatever capitals the person types.
const normalizeEmail = (email: string) => email.trim().toLowerCase();

const RESET_EMAIL: Record<
  EmailLang,
  { subject: string; intro: string; button: string; footer: string }
> = {
  ru: {
    subject: 'сброс пароля',
    intro: 'Вы запросили сброс пароля для вашего аккаунта GreenRanger.',
    button: 'Сбросить пароль',
    footer:
      'Ссылка действительна 1 час.<br>Если вы не запрашивали сброс — просто проигнорируйте это письмо.',
  },
  en: {
    subject: 'password reset',
    intro: 'You asked to reset the password for your GreenRanger account.',
    button: 'Reset password',
    footer:
      'The link is valid for 1 hour.<br>If you did not ask for this, just ignore this email.',
  },
  kk: {
    subject: 'құпия сөзді қалпына келтіру',
    intro:
      'Сіз GreenRanger аккаунтыңыздың құпия сөзін қалпына келтіруді сұрадыңыз.',
    button: 'Құпия сөзді қалпына келтіру',
    footer:
      'Сілтеме 1 сағат бойы жарамды.<br>Егер сіз сұрамаған болсаңыз, бұл хатты елемей-ақ қойыңыз.',
  },
  ko: {
    subject: '비밀번호 재설정',
    intro: 'GreenRanger 계정의 비밀번호 재설정을 요청하셨습니다.',
    button: '비밀번호 재설정',
    footer:
      '링크는 1시간 동안 유효합니다.<br>요청하지 않으셨다면 이 메일을 무시하세요.',
  },
};

@Injectable()
export class AuthService {
  // Per email; the controller adds a per-address limit on top.
  private logins = new AttemptLimiter(10, WINDOW_MS);
  private resetMails = new AttemptLimiter(3, WINDOW_MS);
  // All accounts together: stops a script from using up the day's emails.
  private allResetMails = new AttemptLimiter(50, 24 * 60 * 60 * 1000);
  private deletions = new AttemptLimiter(5, WINDOW_MS);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = normalizeEmail(dto.email);
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('Email already registered');

    const hashed = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user
      .create({
        data: { name: dto.name, email, password: hashed },
        select: { id: true, email: true, name: true, role: true },
      })
      .catch((err: unknown) => {
        // the same address registered twice at once
        if (isDuplicate(err)) {
          throw new ConflictException('Email already registered');
        }
        throw err;
      });

    return {
      user: { ...user, role: user.role.toLowerCase() },
      token: this.signToken(user.id, user.email),
    };
  }

  async login(dto: LoginDto) {
    const key = normalizeEmail(dto.email);
    if (!this.logins.allow(key)) {
      throw new HttpException(
        'Too many attempts, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.prisma.user.findUnique({ where: { email: key } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    this.logins.reset(key);
    const { password: _, ...safe } = user;
    return {
      user: { ...safe, role: safe.role.toLowerCase() },
      token: this.signToken(user.id, user.email),
    };
  }

  async forgotPassword(rawEmail: string, lang: EmailLang = 'ru') {
    const email = normalizeEmail(rawEmail);
    // Same answer as below, so hitting the limit reveals nothing about the account.
    if (!this.resetMails.allow(email)) {
      return { message: 'If this email exists, a reset link has been sent.' };
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    // Always return success to not leak whether email exists
    if (!user || !this.allResetMails.allow('all'))
      return { message: 'If this email exists, a reset link has been sent.' };

    // Expire any existing tokens for this user
    await this.prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt },
    });

    const frontendUrl =
      process.env.FRONTEND_URL?.split(',')[0] ?? 'https://greenranger.kz';
    const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

    const text = RESET_EMAIL[lang];
    const resend = new Resend(process.env.RESEND_API_KEY);
    // Use verified sender — fall back to Resend's onboarding address until domain is verified
    const from =
      process.env.RESEND_FROM ?? 'GreenRanger — Astana <onboarding@resend.dev>';
    const { error } = await resend.emails.send({
      from,
      to: email,
      subject: `GreenRanger — Astana: ${text.subject}`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#ffffff">
          <!-- Logo -->
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:28px">
            <div style="width:32px;height:32px;border-radius:8px;background:#1a2e1a;display:inline-flex;align-items:center;justify-content:center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2ec4b6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/>
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
              </svg>
            </div>
            <span style="font-weight:700;font-size:17px;color:#1a2e1a;letter-spacing:-0.3px">GreenRanger — Astana</span>
          </div>
          <h2 style="color:#1a2e1a;margin:0 0 8px;font-size:20px">${text.subject}</h2>
          <p style="color:#555;margin-bottom:24px;line-height:1.6">${text.intro}</p>
          <a href="${resetUrl}"
             style="display:inline-block;background:#2ec4b6;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:15px">
            ${text.button}
          </a>
          <p style="color:#aaa;font-size:12px;margin-top:28px;line-height:1.6">${text.footer}</p>
        </div>
      `,
    });
    if (error) {
      // Log but don't expose error details to the client
      console.error('[Resend] Failed to send reset email:', error);
    }

    return { message: 'If this email exists, a reset link has been sent.' };
  }

  async resetPassword(token: string, newPassword: string) {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!record || record.used || record.expiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashed = await bcrypt.hash(newPassword, 12);

    const user = await this.prisma.$transaction(async (tx) => {
      // Claim the token first: two requests with the same link can't both pass.
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, used: false },
        data: { used: true },
      });
      if (claimed.count === 0) {
        throw new BadRequestException('Invalid or expired reset token');
      }
      return tx.user.update({
        where: { id: record.userId },
        data: { password: hashed },
      });
    });
    this.logins.reset(user.email.toLowerCase());

    return { message: 'Password updated successfully' };
  }

  // Deletes the account and everything tied to it. Points that are already published stay
  // on the map without a submitter; points still waiting for review are removed.
  async deleteAccount(userId: string, password: string) {
    if (!this.deletions.allow(userId)) {
      throw new HttpException(
        'Too many attempts, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    // An admin deleting the last admin would lock the site's moderation.
    if (user.role === 'ADMIN') {
      throw new ForbiddenException('Admin accounts cannot be deleted here');
    }

    await this.prisma.$transaction(async (tx) => {
      const pending = await tx.location.findMany({
        where: { submittedById: userId, verified: false },
        select: { id: true },
      });
      const pendingIds = pending.map((l) => l.id);
      await tx.review.deleteMany({
        where: { OR: [{ userId }, { locationId: { in: pendingIds } }] },
      });
      await tx.location.deleteMany({ where: { id: { in: pendingIds } } });
      await tx.location.updateMany({
        where: { submittedById: userId },
        data: { submittedById: null },
      });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.user.delete({ where: { id: userId } });
    });
    this.logins.reset(user.email.toLowerCase());
    this.deletions.reset(userId);
    return { ok: true };
  }

  private signToken(userId: string, email: string) {
    return this.jwt.sign({ sub: userId, email });
  }
}
