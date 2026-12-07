import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  TOTAL_CELLS,
  type CreateMatchHistoryDto,
  type MatchHistoryDto,
} from '@caro/shared';
import {
  HISTORY_REPOSITORY,
  type IHistoryRepository,
} from '../domain/history.repository.port';

@Injectable()
export class HistoryService {
  constructor(
    @Inject(HISTORY_REPOSITORY)
    private readonly repo: IHistoryRepository,
  ) {}

  list(userId: string): Promise<MatchHistoryDto[]> {
    return this.repo.findByUserId(userId);
  }

  async create(
    userId: string,
    input: CreateMatchHistoryDto,
  ): Promise<MatchHistoryDto> {
    if (input.mode === 'PVE' && !input.difficulty) {
      throw new BadRequestException('Độ khó AI không hợp lệ.');
    }
    if (!Number.isInteger(input.totalMoves) || input.totalMoves < 1 || input.totalMoves > TOTAL_CELLS) {
      throw new BadRequestException(`totalMoves phải từ 1 đến ${TOTAL_CELLS}.`);
    }
    const match = await this.repo.createMatch(userId, input);
    if (input.mode === 'PVE') {
      await this.repo.updatePlayerElo(userId, input.winner, input.humanPlayer);
    }
    return match;
  }

  async clear(userId: string): Promise<{ deletedCount: number }> {
    const deletedCount = await this.repo.deleteByUserId(userId);
    return { deletedCount };
  }
}