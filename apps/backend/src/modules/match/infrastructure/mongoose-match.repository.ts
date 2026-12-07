import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type {
  CreateMatchRecord,
  IMatchRepository,
  MatchEntity,
  UpdateMatchStateInput,
} from '../domain/match.repository.port';
import { Match, type MatchDocument } from '../schemas/match.schema';

@Injectable()
export class MongooseMatchRepository implements IMatchRepository {
  constructor(
    @InjectModel(Match.name) private readonly matchModel: Model<Match>,
  ) {}

  async create(input: CreateMatchRecord): Promise<MatchEntity> {
    const doc = await this.matchModel.create(input);
    return this.toEntity(doc);
  }

  async findById(matchId: string): Promise<MatchEntity | null> {
    if (!Types.ObjectId.isValid(matchId)) return null;
    const doc = await this.matchModel.findById(matchId).exec();
    return doc ? this.toEntity(doc) : null;
  }

  async updateState(
    matchId: string,
    input: UpdateMatchStateInput,
  ): Promise<MatchEntity | null> {
    const doc = await this.matchModel
      .findByIdAndUpdate(matchId, { $set: input }, { new: true })
      .exec();
    return doc ? this.toEntity(doc) : null;
  }

  private toEntity(match: MatchDocument): MatchEntity {
    return {
      id: match.id,
      userId: match.userId.toString(),
      mode: match.mode,
      ...(match.difficulty ? { difficulty: match.difficulty } : {}),
      humanPlayer: match.humanPlayer,
      currentTurn: match.currentTurn,
      board: match.board,
      moves: match.moves,
      status: match.status,
      winner: match.winner,
      winningLine: match.winningLine,
    };
  }
}
