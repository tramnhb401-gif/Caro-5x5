import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type {
  CreateMatchHistoryDto,
  MatchHistoryDto,
  Player,
} from '@caro/shared';
import { Model } from 'mongoose';
import { User } from '../../auth/schemas/user.schema';
import type { IHistoryRepository } from '../domain/history.repository.port';
import { MatchHistory } from '../schemas/match-history.schema';

@Injectable()
export class MongooseHistoryRepository implements IHistoryRepository {
  constructor(
    @InjectModel(MatchHistory.name)
    private readonly historyModel: Model<MatchHistory>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async findByUserId(userId: string, limit = 100): Promise<MatchHistoryDto[]> {
    const rows = await this.historyModel
      .find({ userId })
      .sort({ playedAt: -1 })
      .limit(limit)
      .lean()
      .exec();
    return rows.map((m) => ({
      id: m._id.toString(),
      mode: m.mode,
      ...(m.difficulty ? { difficulty: m.difficulty } : {}),
      winner: m.winner,
      humanPlayer: m.humanPlayer ?? 'X',
      totalMoves: m.totalMoves,
      playedAt: m.playedAt.toISOString(),
    }));
  }

  async createMatch(
    userId: string,
    input: CreateMatchHistoryDto,
  ): Promise<MatchHistoryDto> {
    const created = await this.historyModel.create({
      ...input,
      userId,
      playedAt: new Date(),
    });
    return {
      id: created.id,
      mode: created.mode,
      ...(created.difficulty ? { difficulty: created.difficulty } : {}),
      winner: created.winner,
      humanPlayer: created.humanPlayer ?? 'X',
      totalMoves: created.totalMoves,
      playedAt: created.playedAt.toISOString(),
    };
  }

  async deleteByUserId(userId: string): Promise<number> {
    const res = await this.historyModel.deleteMany({ userId }).exec();
    return res.deletedCount;
  }

  async updatePlayerElo(
    userId: string,
    winner: Player | 'DRAW',
    humanPlayer: Player = 'X',
  ): Promise<void> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) return;

    if (winner === 'DRAW') {
      user.draws += 1;
      user.elo = Math.max(100, user.elo + 5);
    } else if (winner === humanPlayer) {
      user.wins += 1;
      user.elo += 25;
    } else {
      user.losses += 1;
      user.elo = Math.max(100, user.elo - 15);
    }
    await user.save();
  }
}