import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { TrustService } from './trust.service';
import { CreateReportDto } from './dto/create-report.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { AttemptLimiter } from '../auth/attempt-limiter';

@Controller()
export class TrustController {
  // Per account and day, so one person cannot flood the admin queue.
  private reports = new AttemptLimiter(20, 24 * 60 * 60 * 1000);

  constructor(private readonly trust: TrustService) {}

  @Post('locations/:slug/confirm')
  @UseGuards(JwtAuthGuard)
  confirm(@Param('slug') slug: string, @Req() req: any) {
    return this.trust.confirm(slug, req.user.id);
  }

  @Post('locations/:slug/reports')
  @UseGuards(JwtAuthGuard)
  report(
    @Param('slug') slug: string,
    @Body() dto: CreateReportDto,
    @Req() req: any,
  ) {
    if (!this.reports.allow(req.user.id)) {
      throw new HttpException(
        'Too many attempts, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return this.trust.report(slug, req.user.id, dto);
  }

  @Get('admin/reports')
  @UseGuards(AdminGuard)
  listOpen() {
    return this.trust.listOpen();
  }

  @Patch('admin/reports/:id')
  @UseGuards(AdminGuard)
  resolve(@Param('id') id: string, @Body('status') status: string) {
    if (status !== 'RESOLVED' && status !== 'DISMISSED') {
      throw new BadRequestException('status must be RESOLVED or DISMISSED');
    }
    return this.trust.resolve(id, status);
  }
}
