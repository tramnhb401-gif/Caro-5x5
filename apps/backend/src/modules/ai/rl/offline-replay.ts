import { TOTAL_CELLS, type CellValue, type Player } from '@caro/shared';
import {
  FEATURE_COUNT,
  extractMoveFeatures,
  getCandidateActions,
} from './caro-env';
import type { RlCaroAgent, TrajectoryStep } from './rl-agent';

export interface ReplayMatchRecord {
  moves: number[];
  winner: Player | 'DRAW';
}

/** Offline RL / Experience Replay: tái tạo trajectory từ lịch sử nước đi thực tế để cập nhật trọng số RL. */
export function trainFromReplayBuffer(
  agent: RlCaroAgent,
  records: ReplayMatchRecord[],
  learningRate = 0.015,
  gamma = 0.96,
): number {
  let trainedGames = 0;

  for (const record of records) {
    if (!Array.isArray(record.moves) || record.moves.length === 0) continue;

    const board: CellValue[] = Array<CellValue>(TOTAL_CELLS).fill(null);
    const trajectory: TrajectoryStep[] = [];
    let currentPlayer: Player = 'X';
    let valid = true;

    for (const move of record.moves) {
      if (
        !Number.isInteger(move) ||
        move < 0 ||
        move >= TOTAL_CELLS ||
        board[move] !== null
      ) {
        valid = false;
        break;
      }

      const candidates = getCandidateActions(board, 2);
      if (!candidates.includes(move)) candidates.push(move);

      const featuresList = candidates.map((a) =>
        extractMoveFeatures(board, a, currentPlayer),
      );
      const logits = featuresList.map((f) => agent.scoreFeatures(f));
      const maxLogit = Math.max(...logits);
      const exps = logits.map((v) => Math.exp(v - maxLogit));
      const sumExp = exps.reduce((a, b) => a + b, 0);
      const probs = exps.map((e) => e / sumExp);

      const expectedFeatures = Array<number>(FEATURE_COUNT).fill(0);
      for (let k = 0; k < featuresList.length; k++) {
        for (let j = 0; j < FEATURE_COUNT; j++) {
          expectedFeatures[j] += probs[k] * featuresList[k][j];
        }
      }

      const chosenIdx = candidates.indexOf(move);
      trajectory.push({
        player: currentPlayer,
        chosenFeatures: featuresList[chosenIdx],
        expectedFeatures,
      });

      board[move] = currentPlayer;
      currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    }

    if (!valid || trajectory.length === 0) continue;
    const winner: Player | null =
      record.winner === 'DRAW' ? null : record.winner;
    agent.updateFromEpisode(trajectory, winner, learningRate, gamma);
    trainedGames += 1;
  }

  return trainedGames;
}
