import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BoardService } from './board.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('board')
export class BoardController {
  constructor(private readonly board: BoardService) {}

  @Get()
  top() {
    return this.board.top();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  mine(@Req() req: any) {
    return this.board.mine(req.user.id);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  setVisible(@Body('showOnBoard') showOnBoard: unknown, @Req() req: any) {
    if (typeof showOnBoard !== 'boolean') {
      throw new BadRequestException('showOnBoard must be true or false');
    }
    return this.board.setVisible(req.user.id, showOnBoard);
  }
}
