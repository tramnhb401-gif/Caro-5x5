import { describe, it, expect } from 'vitest';
import { checkGameResult } from './game-rules';
import { CellValue } from './types';
import { BOARD_SIZE, TOTAL_CELLS } from './constants';

const emptyBoard = (): CellValue[] => Array(TOTAL_CELLS).fill(null);

describe('Luật Caro 15x15 (5 quân liên tiếp)', () => {
  it('1. Bàn cờ trống phải trả về PLAYING', () => {
    const res = checkGameResult(emptyBoard());
    expect(res).toEqual({ status: 'PLAYING', winner: null, winningLine: [] });
  });

  it('2. Thắng hàng ngang (5 quân X liên tiếp)', () => {
    const board = emptyBoard();
    [0, 1, 2, 3, 4].forEach((i) => (board[i] = 'X'));
    const res = checkGameResult(board);
    expect(res.status).toBe('WIN');
    expect(res.winner).toBe('X');
    expect(res.winningLine).toEqual([0, 1, 2, 3, 4]);
  });

  it('3. Thắng hàng dọc (5 quân O liên tiếp)', () => {
    const board = emptyBoard();
    [1, 16, 31, 46, 61].forEach((i) => (board[i] = 'O'));
    const res = checkGameResult(board);
    expect(res.status).toBe('WIN');
    expect(res.winner).toBe('O');
    expect(res.winningLine).toEqual([1, 16, 31, 46, 61]);
  });

  it('4. Thắng chéo chính \\ (5 quân X liên tiếp)', () => {
    const board = emptyBoard();
    [0, 16, 32, 48, 64].forEach((i) => (board[i] = 'X'));
    const res = checkGameResult(board);
    expect(res.status).toBe('WIN');
    expect(res.winner).toBe('X');
    expect(res.winningLine).toEqual([0, 16, 32, 48, 64]);
  });

  it('5. Thắng chéo phụ / (5 quân O liên tiếp)', () => {
    const board = emptyBoard();
    [4, 18, 32, 46, 60].forEach((i) => (board[i] = 'O'));
    const res = checkGameResult(board);
    expect(res.status).toBe('WIN');
    expect(res.winner).toBe('O');
    expect(res.winningLine).toEqual([4, 18, 32, 46, 60]);
  });

  it('6. Không bị tính thắng nhầm khi gãy dòng (cuối hàng 0 + đầu hàng 1)', () => {
    const board = emptyBoard();
    [13, 14, 15, 16, 17].forEach((i) => (board[i] = 'X'));
    const res = checkGameResult(board);
    expect(res.status).toBe('PLAYING');
    expect(res.winner).toBeNull();
  });

  it('7. Mới có 4 quân liên tiếp thì vẫn đang chơi', () => {
    const board = emptyBoard();
    [10, 11, 12, 13].forEach((i) => (board[i] = 'X'));
    const res = checkGameResult(board);
    expect(res.status).toBe('PLAYING');
  });

  it('8. Đầy 225 ô không ai đủ 5 quân thì phải trả về DRAW', () => {
    const drawBoard: CellValue[] = Array.from({ length: TOTAL_CELLS }, (_, i) => {
      const row = Math.floor(i / BOARD_SIZE);
      const col = i % BOARD_SIZE;
      return (Math.floor(row / 2) + col) % 2 === 0 ? 'X' : 'O';
    });
    const res = checkGameResult(drawBoard);
    expect(res).toEqual({ status: 'DRAW', winner: null, winningLine: [] });
  });
});