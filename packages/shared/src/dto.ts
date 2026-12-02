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
}

export type MatchHistoryDto = MatchHistoryItem;

export type LeaderboardEntryDto = Omit<LeaderboardEntry, 'isCurrentUser'>;

export interface LogoutResponseDto {
  message: string;
}

export type EmptyRequestDto = Record<string, never>;
