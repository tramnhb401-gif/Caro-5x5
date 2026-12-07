import { CaroRlEnv } from './caro-env';
import type { RlCaroAgent } from './rl-agent';

export interface ArenaResult {
  games: number;
  challengerWins: number;
  incumbentWins: number;
  draws: number;
  winRate: number;
  eloDelta: number;
}

/** Đấu đối kháng giữa challenger và incumbent (luân phiên đi X/O) để kiểm chứng trước khi promote checkpoint. */
export function evaluateInArena(
  challenger: RlCaroAgent,
  incumbent: RlCaroAgent,
  games = 20,
  temperature = 0.15,
): ArenaResult {
  const env = new CaroRlEnv();
  let challengerWins = 0;
  let incumbentWins = 0;
  let draws = 0;

  for (let g = 0; g < games; g++) {
    env.reset();
    const challengerSide = g % 2 === 0 ? 'X' : 'O';

    while (!env.done) {
      const actor =
        env.currentPlayer === challengerSide ? challenger : incumbent;
      const { moveIndex } = actor.selectMove(
        env.board,
        env.currentPlayer,
        temperature,
      );
      if (moveIndex === null) break;
      env.step(moveIndex);
    }

    if (env.winner === null) draws++;
    else if (env.winner === challengerSide) challengerWins++;
    else incumbentWins++;
  }

  const score = (challengerWins + draws * 0.5) / Math.max(1, games);
  const clamped = Math.min(0.99, Math.max(0.01, score));
  const eloDelta = Math.round(-400 * Math.log10(1 / clamped - 1));

  return {
    games,
    challengerWins,
    incumbentWins,
    draws,
    winRate: Number(score.toFixed(4)),
    eloDelta,
  };
}
