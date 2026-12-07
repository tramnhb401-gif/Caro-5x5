import type { UserProfileDto } from '@caro/shared';

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');

export interface StoredUser extends UserProfileDto {
  passwordSalt: string;
  passwordHash: string;
}

export interface CreateUserInput {
  username: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
}

export interface IAuthRepository {
  emailExists(email: string): Promise<boolean>;
  createUser(input: CreateUserInput): Promise<UserProfileDto>;
  findUserWithCredentialsByEmail(email: string): Promise<StoredUser | null>;
  findUserProfileById(userId: string): Promise<UserProfileDto | null>;
  createSession(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
  findActiveSessionUserId(tokenHash: string): Promise<string | null>;
}
