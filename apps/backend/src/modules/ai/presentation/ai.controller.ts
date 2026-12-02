import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  AiDifficulty,
  AiMoveRequestDto,
  CellValue,
  Player,
} from '@caro/shared';
import { GetAiMoveUseCase } from '../application/get-ai-move.use-case';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isArrayOf<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is T[] {
  return Array.isArray(value) && value.every((item: unknown) => isItem(item));
}

function isCellValue(value: unknown): value is CellValue {
  return value === null || value === 'X' || value === 'O';
}

function isPlayer(value: unknown): value is Player {
  return value === 'X' || value === 'O';
}

function isAiDifficulty(value: unknown): value is AiDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard';
}

function parseAiMoveRequest(body: unknown): AiMoveRequestDto {
  if (!isRecord(body)) {
    throw new BadRequestException('Dữ liệu yêu cầu không hợp lệ.');
  }

  const { board, ai_player: aiPlayer, difficulty } = body;
  if (
    !isArrayOf(board, isCellValue) ||
    board.length !== 25 ||
    !isPlayer(aiPlayer) ||
    !isAiDifficulty(difficulty)
  ) {
    throw new BadRequestException('Dữ liệu nước đi AI không hợp lệ.');
  }

  return { board, ai_player: aiPlayer, difficulty };
}

@Controller('ai')
@ApiTags('AI')
export class AiController {
  constructor(private readonly getAiMove: GetAiMoveUseCase) {}

  @Post('move')
  @ApiOperation({ summary: 'Tính nước đi cho AI' })
  @ApiOkResponse({
    description: 'Trả về chỉ số ô AI chọn, hoặc null nếu bàn cờ đầy.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['board', 'ai_player', 'difficulty'],
      properties: {
        board: {
          type: 'array',
          minItems: 25,
          maxItems: 25,
          items: { type: 'string', enum: ['X', 'O'], nullable: true },
          example: Array(25).fill(null),
        },
        ai_player: { type: 'string', enum: ['X', 'O'], example: 'O' },
        difficulty: {
          type: 'string',
          enum: ['easy', 'medium', 'hard'],
          example: 'medium',
        },
      },
    },
  })
  move(@Body() body: unknown) {
    const request = parseAiMoveRequest(body);
    return this.getAiMove.execute(
      request.board,
      request.ai_player,
      request.difficulty,
    );
  }
}
