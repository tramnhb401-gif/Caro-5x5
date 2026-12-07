export function calcWinRate(wins: number, losses: number, draws: number): string {
  const total = wins + losses + draws;
  if (total === 0) return '0%';
  return `${Math.round((wins / total) * 100)}%`;
}