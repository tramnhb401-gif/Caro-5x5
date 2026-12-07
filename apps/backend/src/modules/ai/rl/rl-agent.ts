import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { CellValue, Player } from '@caro/shared';
import {
  FEATURE_COUNT,
  extractMoveFeatures,
  getCandidateActions,
} from './caro-env';

export interface RlModelCheckpoint {
  version: string;
  algorithm: string;
  episodesTrained: number;
  benchmarkElo?: number;
  weights: number[];
  updatedAt: string;
}

export interface TrajectoryStep {
  player: Player;
  chosenFeatures: number[];
  expectedFeatures: number[];
}

// Trọng số khởi tạo nhẹ trước khi tự học qua self-play
const INITIAL_WEIGHTS: number[] = [
  6.0, // own_win_5
  5.2, // opp_block_5
  3.2, // own_open_4
  2.8, // opp_open_4
  1.4, // own_half_4
  1.2, // opp_half_4
  1.3, // own_open_3
  1.1, // opp_open_3
  0.4, // own_open_2
  0.3, // opp_open_2
  2.2, // own_fork_3
  0.35, // center_bias
];

/** RL Softmax Policy Agent thuần TypeScript (REINFORCE + Discounted Return). */
export class RlCaroAgent {
  weights: number[];
  episodesTrained = 0;
  benchmarkElo = 1000;
  version = 'ts-rl-pg-v1';

  constructor(initialWeights?: number[]) {
    this.weights = initialWeights
      ? [...initialWeights]
      : [...INITIAL_WEIGHTS];
    if (this.weights.length !== FEATURE_COUNT) {
      this.weights = [...INITIAL_WEIGHTS];
    }
  }

  scoreFeatures(features: number[]): number {
    let total = 0;
    for (let i = 0; i < FEATURE_COUNT; i++) {
      total += this.weights[i] * features[i];
    }
    return total;
  }

  /** Xếp hạng các nước đi ứng viên theo policy score để dùng cho Alpha-Beta / MCTS. */
  rankMoves(
    board: CellValue[],
    player: Player,
    radius = 2,
  ): Array<{ moveIndex: number; score: number }> {
    const candidates = getCandidateActions(board, radius);
    return candidates
      .map((moveIndex) => ({
        moveIndex,
        score: this.scoreFeatures(extractMoveFeatures(board, moveIndex, player)),
      }))
      .sort((a, b) => b.score - a.score);
  }

  /** Đánh giá trạng thái bàn cờ hiện tại từ góc nhìn của `player` dựa trên trọng số RL. */
  evaluateBoard(board: CellValue[], player: Player): number {
    const ownBest = this.rankMoves(board, player, 2)[0]?.score ?? 0;
    const opp: Player = player === 'X' ? 'O' : 'X';
    const oppBest = this.rankMoves(board, opp, 2)[0]?.score ?? 0;
    return ownBest - oppBest * 1.05;
  }

  /** Chọn nước đi bằng Softmax Policy (temperature = 0 -> chọn nước tối ưu nhất). */
  selectMove(
    board: CellValue[],
    player: Player,
    temperature = 0,
  ): { moveIndex: number | null; step?: TrajectoryStep } {
    const candidates = getCandidateActions(board, 2);
    if (candidates.length === 0) return { moveIndex: null };
    if (candidates.length === 1) {
      const f = extractMoveFeatures(board, candidates[0], player);
      return {
        moveIndex: candidates[0],
        step: { player, chosenFeatures: f, expectedFeatures: f },
      };
    }

    const featuresList = candidates.map((action) =>
      extractMoveFeatures(board, action, player),
    );
    const logits = featuresList.map((f) => this.scoreFeatures(f));

    if (temperature <= 0) {
      let bestIdx = 0;
      for (let i = 1; i < logits.length; i++) {
        if (logits[i] > logits[bestIdx]) bestIdx = i;
      }
      return { moveIndex: candidates[bestIdx] };
    }

    // Softmax với temperature cho giai đoạn exploration (Self-Play)
    const maxLogit = Math.max(...logits);
    const exps = logits.map((v) => Math.exp((v - maxLogit) / temperature));
    const sumExp = exps.reduce((a, b) => a + b, 0);
    const probs = exps.map((e) => e / sumExp);

    let r = Math.random();
    let chosenIdx = probs.length - 1;
    for (let i = 0; i < probs.length; i++) {
      r -= probs[i];
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }

    // Kỳ vọng đặc trưng E[phi(s, a)] theo policy để tính gradient REINFORCE
    const expectedFeatures = Array<number>(FEATURE_COUNT).fill(0);
    for (let k = 0; k < featuresList.length; k++) {
      for (let j = 0; j < FEATURE_COUNT; j++) {
        expectedFeatures[j] += probs[k] * featuresList[k][j];
      }
    }

    return {
      moveIndex: candidates[chosenIdx],
      step: {
        player,
        chosenFeatures: featuresList[chosenIdx],
        expectedFeatures,
      },
    };
  }

  /** Cập nhật trọng số theo Policy Gradient (REINFORCE) sau mỗi ván Self-Play. */
  updateFromEpisode(
    trajectory: TrajectoryStep[],
    winner: Player | null,
    learningRate = 0.02,
    gamma = 0.97,
  ): void {
    if (trajectory.length === 0) return;

    const totalSteps = trajectory.length;
    for (let t = 0; t < totalSteps; t++) {
      const step = trajectory[t];
      const finalReward =
        winner === null ? 0 : winner === step.player ? 1 : -1;
      const discountedReturn =
        finalReward * Math.pow(gamma, totalSteps - 1 - t);

      for (let j = 0; j < FEATURE_COUNT; j++) {
        const grad = step.chosenFeatures[j] - step.expectedFeatures[j];
        this.weights[j] += learningRate * discountedReturn * grad;
        // Giữ trọng số ổn định trong khoảng hợp lý
        this.weights[j] = Math.max(-10, Math.min(15, this.weights[j]));
      }
    }
    this.episodesTrained += 1;
  }

  saveToFile(filePath: string): void {
    mkdirSync(dirname(filePath), { recursive: true });
    const payload: RlModelCheckpoint = {
      version: this.version,
      algorithm: 'REINFORCE-PolicyGradient-TS',
      episodesTrained: this.episodesTrained,
      benchmarkElo: Math.round(this.benchmarkElo),
      weights: this.weights.map((w) => Number(w.toFixed(4))),
      updatedAt: new Date().toISOString(),
    };
    writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
  }

  loadFromFile(filePath: string): boolean {
    if (!existsSync(filePath)) return false;
    try {
      const raw = JSON.parse(
        readFileSync(filePath, 'utf8'),
      ) as Partial<RlModelCheckpoint>;
      if (Array.isArray(raw.weights) && raw.weights.length === FEATURE_COUNT) {
        this.weights = raw.weights;
        this.episodesTrained = raw.episodesTrained ?? 0;
        this.benchmarkElo = raw.benchmarkElo ?? this.benchmarkElo;
        this.version = raw.version ?? this.version;
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }
}
