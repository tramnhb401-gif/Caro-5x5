import type { ILeaderboardRepository } from '../domain/leaderboard.repository.port';
import { LeaderboardService } from './leaderboard.service';

describe('LeaderboardService', () => {
  it('returns top players from repository', async () => {
    const repo: ILeaderboardRepository = {
      findTopPlayers: async () => [
        { id: 'u1', username: 'Master', elo: 1400, wins: 20, losses: 3 },
      ],
    };
    const service = new LeaderboardService(repo);
    const list = await service.list();

    expect(list).toHaveLength(1);
    expect(list[0].username).toBe('Master');
  });
});
