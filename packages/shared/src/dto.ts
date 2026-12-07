import type {
  AiDifficulty,
  CellValue,
  GameMode,
  LeaderboardEntry,
  MatchHistoryItem,
  Player,
  UserProfile,
} from './types';

export interface RegisterRequestDto {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export type UserProfileDto = UserProfile;

export interface AuthResponseDto {
  accessToken: string;
  user: UserProfileDto;
}

export interface AiMoveRequestDto {
  board: CellValue[];
  ai_player: Player;
  difficulty: AiDifficulty;
}

export interface AiMoveResponseDto {
  move_index: number | null;
}

export interface CreateMatchHistoryDto {
  mode: GameMode;
  difficulty?: AiDifficulty;
  winner: Player | 'DRAW';
  totalMoves: number;
  humanPlayer?: Player;
  moves?: number[];
  aiModelVersion?: string;
}

export interface CreateMatchRequestDto {
  mode: GameMode;
  difficulty?: AiDifficulty;
  humanPlayer?: Player;
}

export interface MakeMoveRequestDto {
  moveIndex: number;
}

export interface MatchResponseDto {
  id: string;
  mode: GameMode;
  difficulty?: AiDifficulty;
  humanPlayer: Player;
  currentTurn: Player;
  board: CellValue[];
  moves: number[];
  status: 'PLAYING' | 'WIN' | 'DRAW';
  winner: Player | null;
  winningLine: number[];
}

export interface AiModelInfoDto {
  version: string;
  algorithm: string;
  episodesTrained: number;
  checkpointLoaded: boolean;
}

export type MatchHistoryDto = MatchHistoryItem;

export type LeaderboardEntryDto = Omit<LeaderboardEntry, 'isCurrentUser'>;

export interface LogoutResponseDto {
  message: string;
}

export type EmptyRequestDto = Record<string, never>;
