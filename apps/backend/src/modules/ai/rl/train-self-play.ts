import { resolve } from 'node:path';
import { evaluateInArena } from './arena';
import { CaroRlEnv } from './caro-env';
import { RlCaroAgent, type TrajectoryStep } from './rl-agent';

const MODEL_PATH = resolve(process.cwd(), 'models/caro15-rl.json');

export function runSelfPlayTraining(
  episodes = 300,
  arenaGames = 20,
  forcePromote = false,
): RlCaroAgent {
  const incumbent = new RlCaroAgent();
  const loaded = incumbent.loadFromFile(MODEL_PATH);
  if (loaded) {
    console.log(
      `[RL] Loaded incumbent (${incumbent.episodesTrained} episodes, Elo ${incumbent.benchmarkElo}): ${MODEL_PATH}`,
    );
  }

  const challenger = new RlCaroAgent([...incumbent.weights]);
  challenger.episodesTrained = incumbent.episodesTrained;
  challenger.benchmarkElo = incumbent.benchmarkElo;
  challenger.version = incumbent.version;

  const env = new CaroRlEnv();
  let xWins = 0;
  let oWins = 0;
  let draws = 0;

  for (let ep = 1; ep <= episodes; ep++) {
    env.reset();
    const trajectory: TrajectoryStep[] = [];
    const temperature = Math.max(0.25, 1.0 - (ep / episodes) * 0.75);

    while (!env.done) {
      const { moveIndex, step } = challenger.selectMove(
        env.board,
        env.currentPlayer,
        temperature,
      );
      if (moveIndex === null) break;
      if (step) trajectory.push(step);
      env.step(moveIndex);
    }

    if (env.winner === 'X') xWins++;
    else if (env.winner === 'O') oWins++;
    else draws++;

    challenger.updateFromEpisode(trajectory, env.winner, 0.025, 0.96);

    if (ep % 50 === 0 || ep === episodes) {
      console.log(
        `[RL Episode ${ep}/${episodes}] X:${xWins} O:${oWins} D:${draws} | temp=${temperature.toFixed(2)}`,
      );
    }
  }

  const arena = evaluateInArena(challenger, incumbent, arenaGames);
  console.log(
    `[RL Arena] Challenger vs Incumbent (${arena.games} games): W:${arena.challengerWins} L:${arena.incumbentWins} D:${arena.draws} | winRate=${(arena.winRate * 100).toFixed(1)}% | eloDelta=${arena.eloDelta >= 0 ? '+' : ''}${arena.eloDelta}`,
  );

  if (forcePromote || !loaded || arena.winRate >= 0.52) {
    challenger.benchmarkElo = Math.max(800, incumbent.benchmarkElo + arena.eloDelta);
    challenger.saveToFile(MODEL_PATH);
    console.log(
      `[RL] Promoted checkpoint (Elo ${challenger.benchmarkElo}) -> ${MODEL_PATH}`,
    );
    return challenger;
  }

  console.log(
    '[RL] Challenger did not beat Arena threshold (52%). Keeping incumbent checkpoint.',
  );
  return incumbent;
}

// Chạy trực tiếp bằng CLI: pnpm --filter @caro/backend train:rl [episodes] [--force]
if (require.main === module) {
  const episodesArg = Number(process.argv[2] ?? 300);
  const forceFlag = process.argv.includes('--force');
  runSelfPlayTraining(
    Number.isFinite(episodesArg) && episodesArg > 0 ? episodesArg : 300,
    20,
    forceFlag,
  );
}
