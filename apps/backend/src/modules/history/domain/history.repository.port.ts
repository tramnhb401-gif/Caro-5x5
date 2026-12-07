import type { CreateMatchHistoryDto, MatchHistoryDto, Player } from '@caro/shared';

export const HISTORY_REPOSITORY = Symbol('HISTORY_REPOSITORY');

export interface IHistoryRepository {
  findByUserId(userId: string, limit?: number): Promise<MatchHistoryDto[]>;
  createMatch(userId: string, input: CreateMatchHistoryDto): Promise<MatchHistoryDto>;
  deleteByUserId(userId: string): Promise<number>;
  updatePlayerElo(userId: string, winner: Player | 'DRAW', humanPlayer?: Player): Promise<void>;
}