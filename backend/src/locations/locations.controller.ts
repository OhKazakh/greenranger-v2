import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
  ParseBoolPipe,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import { LocationsService } from './locations.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { SuggestLocationDto } from './dto/suggest-location.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { AttemptLimiter } from '../auth/attempt-limiter';

@Controller('locations')
export class LocationsController {
  // Per account and day: every suggestion waits for an admin to check it by hand.
  private suggestions = new AttemptLimiter(10, 24 * 60 * 60 * 1000);

  constructor(private locations: LocationsService) {}

  @Get()
  findAll(
    @Query('category') category?: string,
    @Query('materials') materials?: string,
  ) {
    // A repeated ?materials= arrives as an array; String() turns it back into a list.
    const materialList = materials ? String(materials).split(',') : undefined;
    return this.locations.findAll({ category, materials: materialList });
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.locations.findBySlug(slug);
  }

  // Admin only: this can publish a point directly. Everyone else uses /suggest.
  @Post()
  @UseGuards(AdminGuard)
  create(@Body() dto: CreateLocationDto, @Req() req: Request) {
    const user = (req as any).user as { id: string } | undefined;
    return this.locations.create(dto, user?.id);
  }

  @Post('suggest')
  @UseGuards(JwtAuthGuard)
  suggest(@Body() dto: SuggestLocationDto, @Req() req: Request) {
    const user = (req as any).user as { id: string };
    if (!this.suggestions.allow(user.id)) {
      throw new HttpException(
        'Too many attempts, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return this.locations.suggest(dto, user.id);
  }

  @Get('admin/all')
  @UseGuards(AdminGuard)
  findAllAdmin() {
    return this.locations.findAllAdmin();
  }

  @Patch(':id/verify')
  @UseGuards(AdminGuard)
  verify(
    @Param('id') id: string,
    @Body('verified', ParseBoolPipe) verified: boolean,
  ) {
    return this.locations.setVerified(id, verified);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.locations.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) {
    return this.locations.remove(id);
  }
}
