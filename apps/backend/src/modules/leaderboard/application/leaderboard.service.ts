import { Inject, Injectable } from '@nestjs/common';
import type { LeaderboardEntryDto } from '@caro/shared';
import {
  LEADERBOARD_REPOSITORY,
  type ILeaderboardRepository,
} from '../domain/leaderboard.repository.port';

@Injectable()
export class LeaderboardService {
  constructor(
    @Inject(LEADERBOARD_REPOSITORY)
    private readonly leaderboardRepo: ILeaderboardRepository,
  ) {}

  list(): Promise<LeaderboardEntryDto[]> {
    return this.leaderboardRepo.findTopPlayers(100);
  }
}
