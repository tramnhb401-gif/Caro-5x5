import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { LeaderboardEntryDto } from '@caro/shared';
import { Model } from 'mongoose';
import { User } from '../../auth/schemas/user.schema';
import type { ILeaderboardRepository } from '../domain/leaderboard.repository.port';

@Injectable()
export class MongooseLeaderboardRepository implements ILeaderboardRepository {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async findTopPlayers(limit = 100): Promise<LeaderboardEntryDto[]> {
    const users = await this.userModel
      .find()
      .select('username elo wins losses')
      .sort({ elo: -1, wins: -1, username: 1 })
      .limit(limit)
      .lean()
      .exec();
    return users.map((user) => ({
      id: user._id.toString(),
      username: user.username,
      elo: user.elo,
      wins: user.wins,
      losses: user.losses,
    }));
  }
}
