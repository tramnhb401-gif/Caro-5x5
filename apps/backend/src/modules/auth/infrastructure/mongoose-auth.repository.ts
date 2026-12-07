import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { UserProfileDto } from '@caro/shared';
import { Model } from 'mongoose';
import type {
  CreateUserInput,
  IAuthRepository,
  StoredUser,
} from '../domain/auth.repository.port';
import { AuthSession } from '../schemas/auth-session.schema';
import { User, type UserDocument } from '../schemas/user.schema';

@Injectable()
export class MongooseAuthRepository implements IAuthRepository {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSession>,
  ) {}

  async emailExists(email: string): Promise<boolean> {
    return Boolean(await this.userModel.exists({ email }));
  }

  async createUser(input: CreateUserInput): Promise<UserProfileDto> {
    const user = await this.userModel.create(input);
    return this.toProfile(user);
  }

  async findUserWithCredentialsByEmail(
    email: string,
  ): Promise<StoredUser | null> {
    const user = await this.userModel
      .findOne({ email })
      .select('+passwordSalt +passwordHash')
      .exec();
    if (!user) return null;
    return {
      ...this.toProfile(user),
      passwordSalt: user.passwordSalt,
      passwordHash: user.passwordHash,
    };
  }

  async findUserProfileById(userId: string): Promise<UserProfileDto | null> {
    const user = await this.userModel.findById(userId).exec();
    return user ? this.toProfile(user) : null;
  }

  async createSession(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.sessionModel.create({ userId, tokenHash, expiresAt });
  }

  async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
    await this.sessionModel.deleteOne({ tokenHash }).exec();
  }

  async findActiveSessionUserId(tokenHash: string): Promise<string | null> {
    const session = await this.sessionModel
      .findOne({ tokenHash, expiresAt: { $gt: new Date() } })
      .select('userId')
      .lean()
      .exec();
    return session?.userId.toString() ?? null;
  }

  private toProfile(user: UserDocument): UserProfileDto {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      elo: user.elo,
      wins: user.wins,
      losses: user.losses,
      draws: user.draws,
    };
  }
}
