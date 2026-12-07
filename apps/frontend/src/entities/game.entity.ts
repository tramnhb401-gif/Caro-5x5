import type { AiDifficulty, CellValue, GameMode, GameResult, Player } from '@caro/shared';

export interface GameSessionEntity {
  board: CellValue[];
  currentTurn: Player;
  humanPlayer: Player;
  mode: GameMode;
  difficulty: AiDifficulty;
  result: GameResult;
  lastMoveIndex: number | null;
}