import { create } from 'zustand';
import {
  AiDifficulty,
  CellValue,
  GameMode,
  GameResult,
  MatchResponseDto,
  Player,
  TOTAL_CELLS,
} from '@caro/shared';

interface GameState {
  matchId: string | null;
  board: CellValue[];
  moves: number[];
  currentTurn: Player;
  humanPlayer: Player;
  mode: GameMode;
  difficulty: AiDifficulty;
  isAiThinking: boolean;
  result: GameResult;

  initGame: (mode: GameMode, difficulty?: AiDifficulty, humanPlayer?: Player) => void;
  setMatchId: (matchId: string | null) => void;
  setBoard: (board: CellValue[]) => void;
  setMoves: (moves: number[]) => void;
  setCurrentTurn: (turn: Player) => void;
  setAiThinking: (thinking: boolean) => void;
  setResult: (result: GameResult) => void;
  syncFromServerMatch: (match: MatchResponseDto) => void;
  resetBoard: () => void;
}

export const INITIAL_GAME_RESULT: GameResult = {
  status: 'PLAYING',
  winner: null,
  winningLine: [],
};

export const useGameStore = create<GameState>((set, get) => ({
  matchId: null,
  board: Array(TOTAL_CELLS).fill(null),
  moves: [],
  currentTurn: 'X',
  humanPlayer: 'X',
  mode: 'PVP_LOCAL',
  difficulty: 'medium',
  isAiThinking: false,
  result: INITIAL_GAME_RESULT,

  initGame: (mode, difficulty = 'medium', humanPlayer = 'X') =>
    set({
      matchId: null,
      board: Array(TOTAL_CELLS).fill(null),
      moves: [],
      currentTurn: 'X',
      humanPlayer,
      mode,
      difficulty,
      isAiThinking: false,
      result: INITIAL_GAME_RESULT,
    }),

  setMatchId: (matchId) => set({ matchId }),

  setBoard: (board) => set({ board }),

  setMoves: (moves) => set({ moves }),

  setCurrentTurn: (currentTurn) => set({ currentTurn }),

  setAiThinking: (isAiThinking) => set({ isAiThinking }),

  setResult: (result) => set({ result }),

  syncFromServerMatch: (match) =>
    set({
      matchId: match.id,
      board: match.board,
      moves: match.moves,
      currentTurn: match.currentTurn,
      humanPlayer: match.humanPlayer,
      mode: match.mode,
      difficulty: match.difficulty ?? get().difficulty,
      result: {
        status: match.status,
        winner: match.winner,
        winningLine: match.winningLine,
      },
    }),

  resetBoard: () => {
    const { mode, difficulty, humanPlayer, initGame } = get();
    initGame(mode, difficulty, humanPlayer);
  },
}));
