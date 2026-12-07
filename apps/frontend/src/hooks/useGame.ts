import { useCallback, useEffect, useRef } from 'react';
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

export function useGame() {
  const matchId = useGameStore((state) => state.matchId);
  const board = useGameStore((state) => state.board);
  const moves = useGameStore((state) => state.moves);
  const currentTurn = useGameStore((state) => state.currentTurn);
  const humanPlayer = useGameStore((state) => state.humanPlayer);
  const mode = useGameStore((state) => state.mode);
  const difficulty = useGameStore((state) => state.difficulty);
  const isAiThinking = useGameStore((state) => state.isAiThinking);
  const result = useGameStore((state) => state.result);

  const initGame = useGameStore((state) => state.initGame);
  const setBoard = useGameStore((state) => state.setBoard);
  const setMoves = useGameStore((state) => state.setMoves);
  const setCurrentTurn = useGameStore((state) => state.setCurrentTurn);
  const setAiThinking = useGameStore((state) => state.setAiThinking);
  const setResult = useGameStore((state) => state.setResult);
  const syncFromServerMatch = useGameStore((state) => state.syncFromServerMatch);
  const resetBoard = useGameStore((state) => state.resetBoard);

  const { addMatch, refreshHistory } = useHistory();
  const { applyMatchOutcome } = useAuth();

  // Tăng token mỗi khi reset/start game để vô hiệu hóa phản hồi cũ đang bay về
  const sessionRef = useRef(0);
  const aiModelVersionRef = useRef<string>('ts-rl-pg-v1');
  const aiPlayer: Player = humanPlayer === 'X' ? 'O' : 'X';

  useEffect(() => {
    void gameService
      .getAiModelInfo()
      .then((info) => {
        if (info?.version) aiModelVersionRef.current = info.version;
      })
      .catch(() => undefined);

    return () => {
      sessionRef.current += 1;
    };
  }, []);

  const applyLocalOutcome = useCallback(
    (gameMode: GameMode, gameResult: GameResult, playerSide: Player) => {
      if (gameMode !== 'PVE' || gameResult.status === 'PLAYING') return;
      if (gameResult.status === 'DRAW') {
        applyMatchOutcome('DRAW');
      } else if (gameResult.winner === playerSide) {
        applyMatchOutcome('WIN');
      } else {
        applyMatchOutcome('LOSS');
      }
    },
    [applyMatchOutcome],
  );

  const finalizeOfflineMatchIfNeeded = useCallback(
    (
      finalBoard: CellValue[],
      finalMoves: number[],
      gameMode: GameMode,
      aiDiff: AiDifficulty,
      gameResult: GameResult,
    ) => {
      if (gameResult.status === 'PLAYING') return;

      const totalMoves = finalBoard.filter((cell) => cell !== null).length;
      const recordedWinner =
        gameResult.status === 'DRAW'
          ? 'DRAW'
          : (gameResult.winner ?? 'DRAW');
      addMatch({
        mode: gameMode,
        difficulty: gameMode === 'PVE' ? aiDiff : undefined,
        winner: recordedWinner,
        totalMoves,
        humanPlayer,
        moves: finalMoves,
        ...(gameMode === 'PVE'
          ? { aiModelVersion: aiModelVersionRef.current }
          : {}),
      });
      applyLocalOutcome(gameMode, gameResult, humanPlayer);
    },
    [addMatch, applyLocalOutcome, humanPlayer],
  );

  const createServerMatch = useCallback(
    (nextMode: GameMode, nextDifficulty: AiDifficulty, nextHumanPlayer: Player) => {
      if (!gameService.hasRemoteApi()) return;
      const activeSession = sessionRef.current;
      setAiThinking(true);
      void gameService
        .createMatch({
          mode: nextMode,
          ...(nextMode === 'PVE' ? { difficulty: nextDifficulty } : {}),
          humanPlayer: nextHumanPlayer,
        })
        .then((serverMatch) => {
          if (sessionRef.current !== activeSession || !serverMatch) return;
          syncFromServerMatch(serverMatch);
        })
        .catch(() => undefined)
        .finally(() => {
          if (sessionRef.current === activeSession) setAiThinking(false);
        });
    },
    [setAiThinking, syncFromServerMatch],
  );

  const startNewGame = (
    nextMode: GameMode,
    nextDifficulty: AiDifficulty = 'medium',
    nextHumanPlayer: Player = 'X',
  ) => {
    sessionRef.current += 1;
    initGame(nextMode, nextDifficulty, nextHumanPlayer);
    createServerMatch(nextMode, nextDifficulty, nextHumanPlayer);
  };

  const resetGame = () => {
    sessionRef.current += 1;
    resetBoard();
    const { mode: m, difficulty: d, humanPlayer: h } = useGameStore.getState();
    createServerMatch(m, d, h);
  };

  // Fallback offline AI: chỉ chạy khi KHÔNG có matchId từ server
  useEffect(() => {
    if (
      matchId !== null ||
      mode !== 'PVE' ||
      currentTurn === humanPlayer ||
      result.status !== 'PLAYING' ||
      isAiThinking
    ) {
      return;
    }

    const activeSession = sessionRef.current;
    setAiThinking(true);
    void (async () => {
      try {
        const aiMoveIndex = await gameService.requestAiMove({
          board,
          aiPlayer,
          difficulty,
        });
        if (sessionRef.current !== activeSession || aiMoveIndex === null) return;

        const latest = useGameStore.getState();
        if (
          latest.matchId !== null ||
          latest.result.status !== 'PLAYING' ||
          latest.currentTurn !== aiPlayer ||
          latest.board[aiMoveIndex] !== null
        ) {
          return;
        }

        const afterAiBoard = [...latest.board];
        afterAiBoard[aiMoveIndex] = aiPlayer;
        const afterAiMoves = [...latest.moves, aiMoveIndex];
        const afterAiResult = checkGameResult(afterAiBoard);
        setBoard(afterAiBoard);
        setMoves(afterAiMoves);
        setCurrentTurn(humanPlayer);
        setResult(afterAiResult);
        finalizeOfflineMatchIfNeeded(
          afterAiBoard,
          afterAiMoves,
          mode,
          difficulty,
          afterAiResult,
        );
      } finally {
        if (sessionRef.current === activeSession) setAiThinking(false);
      }
    })();
  }, [
    aiPlayer,
    board,
    currentTurn,
    difficulty,
    finalizeOfflineMatchIfNeeded,
    humanPlayer,
    isAiThinking,
    matchId,
    mode,
    result.status,
    setAiThinking,
    setBoard,
    setCurrentTurn,
    setMoves,
    setResult,
  ]);

  const makeMove = async (index: number) => {
    if (
      board[index] !== null ||
      result.status !== 'PLAYING' ||
      isAiThinking ||
      (mode === 'PVE' && currentTurn !== humanPlayer)
    ) {
      return;
    }

    // Luồng server-authoritative qua /api/v1/matches/:id/move
    if (matchId) {
      const activeSession = sessionRef.current;
      setAiThinking(true);
      try {
        const updated = await gameService.submitMatchMove(matchId, index);
        if (sessionRef.current !== activeSession) return;
        syncFromServerMatch(updated);
        if (updated.status !== 'PLAYING') {
          applyLocalOutcome(
            updated.mode,
            {
              status: updated.status,
              winner: updated.winner,
              winningLine: updated.winningLine,
            },
            updated.humanPlayer,
          );
          refreshHistory();
        }
      } finally {
        if (sessionRef.current === activeSession) setAiThinking(false);
      }
      return;
    }

    // Luồng offline fallback
    const nextBoard = [...board];
    nextBoard[index] = currentTurn;
    const nextMoves = [...moves, index];
    const nextResult = checkGameResult(nextBoard);
    const nextTurn: Player = currentTurn === 'X' ? 'O' : 'X';

    setBoard(nextBoard);
    setMoves(nextMoves);
    setCurrentTurn(nextTurn);
    setResult(nextResult);
    finalizeOfflineMatchIfNeeded(
      nextBoard,
      nextMoves,
      mode,
      difficulty,
      nextResult,
    );
  };

  return {
    matchId,
    board,
    moves,
    currentTurn,
    humanPlayer,
    mode,
    difficulty,
    isAiThinking,
    result,
    startNewGame,
    makeMove,
    resetGame,
  };
}
