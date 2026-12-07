import type { LeaderboardEntryDto } from '@caro/shared';

export const LEADERBOARD_REPOSITORY = Symbol('LEADERBOARD_REPOSITORY');

export interface ILeaderboardRepository {
  findTopPlayers(limit?: number): Promise<LeaderboardEntryDto[]>;
}
