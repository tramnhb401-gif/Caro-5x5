import { TOTAL_CELLS, type CellValue } from '@caro/shared';
import { CaroRlEnv } from './caro-env';
import { RlCaroAgent } from './rl-agent';

describe('RlCaroAgent (15x15 TypeScript RL)', () => {
  it('chọn ngay nước thắng 5 quân liên tiếp', () => {
    const agent = new RlCaroAgent();
    const board: CellValue[] = Array<CellValue>(TOTAL_CELLS).fill(null);
    [0, 1, 2, 3].forEach((i) => {
      board[i] = 'X';
    });

    const { moveIndex } = agent.selectMove(board, 'X', 0);
    expect(moveIndex).toBe(4);
  });

  it('chặn ngay nước đối thủ sắp thắng 5 quân', () => {
    const agent = new RlCaroAgent();
    const board: CellValue[] = Array<CellValue>(TOTAL_CELLS).fill(null);
    [15, 16, 17, 18].forEach((i) => {
      board[i] = 'O';
    });

    const { moveIndex } = agent.selectMove(board, 'X', 0);
    expect(moveIndex).toBe(19);
  });

  it('cập nhật trọng số sau 1 ván self-play hoàn chỉnh', () => {
    const env = new CaroRlEnv();
    const agent = new RlCaroAgent();
    const before = [...agent.weights];

    const trajectory = [];
    while (!env.done) {
      const { moveIndex, step } = agent.selectMove(env.board, env.currentPlayer, 0.8);
      if (moveIndex === null) break;
      if (step) trajectory.push(step);
      env.step(moveIndex);
    }

    agent.updateFromEpisode(trajectory, env.winner);
    expect(agent.episodesTrained).toBe(1);
    expect(agent.weights).not.toEqual(before);
  });
});
