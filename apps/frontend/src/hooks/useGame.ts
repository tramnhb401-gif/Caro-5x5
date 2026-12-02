import { useEffect, useRef } from 'react';
import {
  AiDifficulty,
  CellValue,
  GameMode,
  GameResult,
  Player,
  checkGameResult,
} from '@caro/shared';
import { gameService } from '../services/game.service';
import { useGameStore } from '../store/game.store';
import { useHistory } from './useHistory';
import { useAuth } from './useAuth';

function getAiErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = error.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return 'Không thể kết nối tới API AI.';
}

export function useGame() {
  const board = useGameStore((state) => state.board);
  const currentTurn = useGameStore((state) => state.currentTurn);
  const humanPlayer = useGameStore((state) => state.humanPlayer);
  const mode = useGameStore((state) => state.mode);
  const difficulty = useGameStore((state) => state.difficulty);
  const isAiThinking = useGameStore((state) => state.isAiThinking);
  const aiError = useGameStore((state) => state.aiError);
  const result = useGameStore((state) => state.result);

  const initGame = useGameStore((state) => state.initGame);
  const setBoard = useGameStore((state) => state.setBoard);
  const setCurrentTurn = useGameStore((state) => state.setCurrentTurn);
  const setAiThinking = useGameStore((state) => state.setAiThinking);
  const setAiError = useGameStore((state) => state.setAiError);
  const setResult = useGameStore((state) => state.setResult);
  const resetBoard = useGameStore((state) => state.resetBoard);

  const { addMatch } = useHistory();
  const { applyMatchOutcome } = useAuth();

  // Tăng token mỗi khi reset/start game để vô hiệu hóa phản hồi AI cũ đang bay về
  const sessionRef = useRef(0);
  const aiPlayer: Player = humanPlayer === 'X' ? 'O' : 'X';

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
    };
  }, []);

  const finalizeMatchIfNeeded = (
    finalBoard: CellValue[],
    gameMode: GameMode,
    aiDiff: AiDifficulty,
    gameResult: GameResult,
  ) => {
    if (gameResult.status === 'PLAYING') return;

    const totalMoves = finalBoard.filter((cell) => cell !== null).length;
    const recordedWinner =
      gameMode === 'PVE' && gameResult.status === 'WIN'
        ? gameResult.winner === humanPlayer
          ? 'X'
          : 'O'
        : gameResult.status === 'DRAW'
          ? 'DRAW'
          : (gameResult.winner ?? 'DRAW');
    addMatch({
      mode: gameMode,
      difficulty: gameMode === 'PVE' ? aiDiff : undefined,
      winner: recordedWinner,
      totalMoves,
    });

    if (gameMode === 'PVE') {
      if (gameResult.status === 'DRAW') {
        applyMatchOutcome('DRAW');
      } else if (gameResult.winner === humanPlayer) {
        applyMatchOutcome('WIN');
      } else {
        applyMatchOutcome('LOSS');
      }
    }
  };

  const startNewGame = (
    nextMode: GameMode,
    nextDifficulty: AiDifficulty = 'medium',
    nextHumanPlayer: Player = 'X',
  ) => {
    sessionRef.current += 1;
    initGame(nextMode, nextDifficulty, nextHumanPlayer);
  };

  const resetGame = () => {
    sessionRef.current += 1;
    resetBoard();
  };

  useEffect(() => {
    if (
      mode !== 'PVE' ||
      currentTurn === humanPlayer ||
      result.status !== 'PLAYING' ||
      aiError ||
      isAiThinking
    ) {
      return;
    }

    const activeSession = sessionRef.current;
    setAiThinking(true);
    setAiError(null);
    void (async () => {
      try {
        const aiMoveIndex = await gameService.requestAiMove({
          board,
          aiPlayer,
          difficulty,
        });
        if (sessionRef.current !== activeSession) return;
        if (aiMoveIndex === null) {
          throw new Error('API AI không trả về nước đi hợp lệ.');
        }

        const latest = useGameStore.getState();
        if (
          latest.result.status !== 'PLAYING' ||
          latest.currentTurn !== aiPlayer
        )
          return;
        if (latest.board[aiMoveIndex] !== null) {
          throw new Error('API AI chọn một ô đã có quân.');
        }

        const afterAiBoard = [...latest.board];
        afterAiBoard[aiMoveIndex] = aiPlayer;
        const afterAiResult = checkGameResult(afterAiBoard);
        setBoard(afterAiBoard);
        setCurrentTurn(humanPlayer);
        setResult(afterAiResult);
        finalizeMatchIfNeeded(afterAiBoard, mode, difficulty, afterAiResult);
      } catch (error) {
        if (sessionRef.current === activeSession) {
          setAiError(getAiErrorMessage(error));
        }
      } finally {
        if (sessionRef.current === activeSession) setAiThinking(false);
      }
    })();
  }, [
    aiPlayer,
    aiError,
    board,
    currentTurn,
    difficulty,
    finalizeMatchIfNeeded,
    humanPlayer,
    isAiThinking,
    mode,
    result.status,
    setAiThinking,
    setAiError,
    setBoard,
    setCurrentTurn,
    setResult,
  ]);

  const makeMove = (index: number) => {
    if (
      board[index] !== null ||
      result.status !== 'PLAYING' ||
      isAiThinking ||
      (mode === 'PVE' && currentTurn !== humanPlayer)
    )
      return;

    const nextBoard = [...board];
    nextBoard[index] = currentTurn;
    const nextResult = checkGameResult(nextBoard);
    const nextTurn: Player = currentTurn === 'X' ? 'O' : 'X';

    setBoard(nextBoard);
    setCurrentTurn(nextTurn);
    setResult(nextResult);
    finalizeMatchIfNeeded(nextBoard, mode, difficulty, nextResult);
  };

  const retryAiTurn = () => setAiError(null);

  return {
    board,
    currentTurn,
    humanPlayer,
    mode,
    difficulty,
    isAiThinking,
    aiError,
    result,
    startNewGame,
    makeMove,
    resetGame,
    retryAiTurn,
  };
}
