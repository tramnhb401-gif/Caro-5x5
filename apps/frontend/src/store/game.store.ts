import { create } from 'zustand';
import {
  AiDifficulty,
  CellValue,
  GameMode,
  GameResult,
  Player,
  TOTAL_CELLS,
} from '@caro/shared';

interface GameState {
  board: CellValue[];
  currentTurn: Player;
  humanPlayer: Player;
  mode: GameMode;
  difficulty: AiDifficulty;
  isAiThinking: boolean;
  aiError: string | null;
  result: GameResult;

  initGame: (
    mode: GameMode,
    difficulty?: AiDifficulty,
    humanPlayer?: Player,
  ) => void;
  setBoard: (board: CellValue[]) => void;
  setCurrentTurn: (turn: Player) => void;
  setAiThinking: (thinking: boolean) => void;
  setAiError: (error: string | null) => void;
  setResult: (result: GameResult) => void;
  resetBoard: () => void;
}

export const INITIAL_GAME_RESULT: GameResult = {
  status: 'PLAYING',
  winner: null,
  winningLine: [],
};

export const useGameStore = create<GameState>((set, get) => ({
  board: Array(TOTAL_CELLS).fill(null),
  currentTurn: 'X',
  humanPlayer: 'X',
  mode: 'PVP_LOCAL',
  difficulty: 'medium',
  isAiThinking: false,
  aiError: null,
  result: INITIAL_GAME_RESULT,

  initGame: (mode, difficulty = 'medium', humanPlayer = 'X') =>
    set({
      board: Array(TOTAL_CELLS).fill(null),
      currentTurn: 'X',
      humanPlayer,
      mode,
      difficulty,
      isAiThinking: false,
      aiError: null,
      result: INITIAL_GAME_RESULT,
    }),

  setBoard: (board) => set({ board }),

  setCurrentTurn: (currentTurn) => set({ currentTurn }),

  setAiThinking: (isAiThinking) => set({ isAiThinking }),

  setAiError: (aiError) => set({ aiError }),

  setResult: (result) => set({ result }),

  resetBoard: () => {
    const { mode, difficulty, humanPlayer, initGame } = get();
    initGame(mode, difficulty, humanPlayer);
  },
}));
