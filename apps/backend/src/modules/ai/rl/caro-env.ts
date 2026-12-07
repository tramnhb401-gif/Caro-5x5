import {
  BOARD_SIZE,
  TOTAL_CELLS,
  WIN_LENGTH,
  checkGameResult,
  type CellValue,
  type Player,
} from '@caro/shared';

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export const FEATURE_NAMES = [
  'own_win_5',
  'opp_block_5',
  'own_open_4',
  'opp_open_4',
  'own_half_4',
  'opp_half_4',
  'own_open_3',
  'opp_open_3',
  'own_open_2',
  'opp_open_2',
  'own_fork_3',
  'center_bias',
] as const;

export const FEATURE_COUNT = FEATURE_NAMES.length;

export function otherPlayer(player: Player): Player {
  return player === 'X' ? 'O' : 'X';
}

/** Lấy các ô trống trong bán kính `radius` quanh quân đã đánh (Action Masking + Pruning). */
export function getCandidateActions(board: CellValue[], radius = 2): number[] {
  const occupied: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== null) occupied.push(i);
  }
  if (occupied.length === 0) {
    const center = Math.floor(BOARD_SIZE / 2);
    return [center * BOARD_SIZE + center];
  }

  const candidates = new Set<number>();
  for (const idx of occupied) {
    const row = Math.floor(idx / BOARD_SIZE);
    const col = idx % BOARD_SIZE;
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const r = row + dr;
        const c = col + dc;
        if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
          const next = r * BOARD_SIZE + c;
          if (board[next] === null) candidates.add(next);
        }
      }
    }
  }
  return Array.from(candidates);
}

function countLineThrough(
  board: CellValue[],
  row: number,
  col: number,
  dRow: number,
  dCol: number,
  player: Player,
): { length: number; openEnds: number } {
  let length = 1;
  let openEnds = 0;

  for (const sign of [-1, 1]) {
    let step = 1;
    while (step < WIN_LENGTH) {
      const r = row + dRow * step * sign;
      const c = col + dCol * step * sign;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break;
      const cell = board[r * BOARD_SIZE + c];
      if (cell === player) {
        length++;
        step++;
      } else {
        if (cell === null) openEnds++;
        break;
      }
    }
  }

  return { length, openEnds };
}

/** Trích xuất vector 12 đặc trưng chiến thuật chuẩn hóa [0..1] cho 1 nước đi ứng viên. */
export function extractMoveFeatures(
  board: CellValue[],
  action: number,
  player: Player,
): number[] {
  const opp = otherPlayer(player);
  const row = Math.floor(action / BOARD_SIZE);
  const col = action % BOARD_SIZE;

  let ownWin5 = 0;
  let oppBlock5 = 0;
  let ownOpen4 = 0;
  let oppOpen4 = 0;
  let ownHalf4 = 0;
  let oppHalf4 = 0;
  let ownOpen3 = 0;
  let oppOpen3 = 0;
  let ownOpen2 = 0;
  let oppOpen2 = 0;

  for (const [dr, dc] of DIRECTIONS) {
    const own = countLineThrough(board, row, col, dr, dc, player);
    if (own.length >= WIN_LENGTH) ownWin5 = 1;
    else if (own.length === 4 && own.openEnds === 2) ownOpen4 += 1;
    else if (own.length === 4 && own.openEnds === 1) ownHalf4 += 1;
    else if (own.length === 3 && own.openEnds === 2) ownOpen3 += 1;
    else if (own.length === 2 && own.openEnds === 2) ownOpen2 += 1;

    const enemy = countLineThrough(board, row, col, dr, dc, opp);
    if (enemy.length >= WIN_LENGTH) oppBlock5 = 1;
    else if (enemy.length === 4 && enemy.openEnds === 2) oppOpen4 += 1;
    else if (enemy.length === 4 && enemy.openEnds === 1) oppHalf4 += 1;
    else if (enemy.length === 3 && enemy.openEnds === 2) oppOpen3 += 1;
    else if (enemy.length === 2 && enemy.openEnds === 2) oppOpen2 += 1;
  }

  const ownFork3 = ownOpen3 >= 2 ? 1 : 0;
  const center = (BOARD_SIZE - 1) / 2;
  const centerBias =
    1 - (Math.abs(row - center) + Math.abs(col - center)) / (BOARD_SIZE - 1);

  return [
    ownWin5,
    oppBlock5,
    Math.min(ownOpen4, 2) / 2,
    Math.min(oppOpen4, 2) / 2,
    Math.min(ownHalf4, 2) / 2,
    Math.min(oppHalf4, 2) / 2,
    Math.min(ownOpen3, 2) / 2,
    Math.min(oppOpen3, 2) / 2,
    Math.min(ownOpen2, 3) / 3,
    Math.min(oppOpen2, 3) / 3,
    ownFork3,
    Math.max(0, centerBias),
  ];
}

export interface StepResult {
  done: boolean;
  winner: Player | null;
  reward: number;
}

/** Môi trường RL Caro 15x15 thuần TypeScript dùng cho Self-Play. */
export class CaroRlEnv {
  board: CellValue[] = Array<CellValue>(TOTAL_CELLS).fill(null);
  currentPlayer: Player = 'X';
  done = false;
  winner: Player | null = null;

  reset(): void {
    this.board = Array<CellValue>(TOTAL_CELLS).fill(null);
    this.currentPlayer = 'X';
    this.done = false;
    this.winner = null;
  }

  step(action: number): StepResult {
    if (this.done || this.board[action] !== null) {
      throw new Error(`Invalid RL action: ${action}`);
    }
    this.board[action] = this.currentPlayer;
    const res = checkGameResult(this.board);

    if (res.status === 'WIN') {
      this.done = true;
      this.winner = res.winner;
      return { done: true, winner: res.winner, reward: 1 };
    }
    if (res.status === 'DRAW') {
      this.done = true;
      this.winner = null;
      return { done: true, winner: null, reward: 0 };
    }

    this.currentPlayer = otherPlayer(this.currentPlayer);
    return { done: false, winner: null, reward: 0 };
  }
}
