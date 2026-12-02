import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type {
  AiDifficulty,
  CreateMatchHistoryDto,
  GameMode,
  Player,
} from '@caro/shared';
import { Request } from 'express';
import { AuthGuard } from '../../auth/application/auth.guard';
import { HistoryService } from '../application/history.service';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isGameMode(value: unknown): value is GameMode {
  return value === 'PVE' || value === 'PVP_LOCAL';
}

function isDifficulty(value: unknown): value is AiDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard';
}

function isWinner(value: unknown): value is Player | 'DRAW' {
  return value === 'X' || value === 'O' || value === 'DRAW';
}

function parseCreateMatchHistory(body: unknown): CreateMatchHistoryDto {
  if (!isRecord(body)) {
    throw new BadRequestException('Dữ liệu lịch sử không hợp lệ.');
  }

  const { mode, difficulty, winner, totalMoves } = body;
  if (
    !isGameMode(mode) ||
    !isWinner(winner) ||
    typeof totalMoves !== 'number' ||
    !Number.isInteger(totalMoves)
  ) {
    throw new BadRequestException('Dữ liệu lịch sử không hợp lệ.');
  }

  if (mode === 'PVE' && !isDifficulty(difficulty)) {
    throw new BadRequestException('Độ khó AI không hợp lệ.');
  }

  return {
    mode,
    ...(isDifficulty(difficulty) ? { difficulty } : {}),
    winner,
    totalMoves,
  };
}

interface AuthenticatedRequest extends Request {
  userId: string;
}

@Controller('history')
@UseGuards(AuthGuard)
@ApiTags('History')
@ApiBearerAuth('access-token')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get()
  @ApiOperation({ summary: 'Xem lịch sử đấu của tài khoản' })
  @ApiOkResponse({ description: 'Danh sách ván đấu đã lưu.' })
  list(@Req() request: AuthenticatedRequest) {
    return this.historyService.list(request.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Lưu kết quả một ván đấu' })
  @ApiCreatedResponse({ description: 'Lịch sử ván đấu đã được lưu.' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['mode', 'winner', 'totalMoves'],
      properties: {
        mode: { type: 'string', enum: ['PVE', 'PVP_LOCAL'], example: 'PVE' },
        difficulty: {
          type: 'string',
          enum: ['easy', 'medium', 'hard'],
          example: 'medium',
        },
        winner: { type: 'string', enum: ['X', 'O', 'DRAW'], example: 'X' },
        totalMoves: { type: 'integer', minimum: 0, maximum: 25, example: 8 },
      },
    },
  })
  create(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.historyService.create(
      request.userId,
      parseCreateMatchHistory(body),
    );
  }

  @Delete()
  @ApiOperation({ summary: 'Xóa toàn bộ lịch sử đấu' })
  @ApiOkResponse({ description: 'Lịch sử đấu đã được xóa.' })
  clear(@Req() request: AuthenticatedRequest) {
    return this.historyService.clear(request.userId);
  }
}
