import { BadRequestException } from '@nestjs/common';
import type { IHistoryRepository } from '../domain/history.repository.port';
import { HistoryService } from './history.service';

describe('HistoryService', () => {
  let eloCalls: Array<{ winner: string; humanPlayer?: string }>;
  let service: HistoryService;

  beforeEach(() => {
    eloCalls = [];
    const repo: IHistoryRepository = {
      findByUserId: async () => [],
      createMatch: async (_userId, input) => ({
        id: 'h1',
        ...input,
        playedAt: new Date().toISOString(),
      }),
      deleteByUserId: async () => 3,
      updatePlayerElo: async (_userId, winner, humanPlayer) => {
        eloCalls.push({ winner, humanPlayer });
      },
    };
    service = new HistoryService(repo);
  });

  it('rejects PVE without difficulty and invalid totalMoves', async () => {
    await expect(
      service.create('u1', { mode: 'PVE', winner: 'X', totalMoves: 9 }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create('u1', { mode: 'PVP_LOCAL', winner: 'X', totalMoves: 0 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('forwards humanPlayer when updating PVE Elo and clears history', async () => {
    await service.create('u1', {
      mode: 'PVE',
      difficulty: 'hard',
      winner: 'O',
      humanPlayer: 'O',
      totalMoves: 12,
      moves: [112, 113],
    });
    expect(eloCalls).toEqual([{ winner: 'O', humanPlayer: 'O' }]);
    expect(await service.clear('u1')).toEqual({ deletedCount: 3 });
  });
});
