import { BOARD_SIZE } from '@caro/shared';

export function indexToCoord(index: number, size = BOARD_SIZE) {
  return { row: Math.floor(index / size), col: index % size };
}

export function coordToIndex(row: number, col: number, size = BOARD_SIZE) {
  return row * size + col;
}

export function formatCellLabel(index: number, size = BOARD_SIZE): string {
  const { row, col } = indexToCoord(index, size);
  const colLetter = String.fromCharCode(65 + col); // A..O
  return `${colLetter}${row + 1}`;
}