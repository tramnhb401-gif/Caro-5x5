import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../auth/schemas/user.schema';
import { LeaderboardController } from './presentation/leaderboard.controller';
import { LeaderboardService } from './application/leaderboard.service';
import { LEADERBOARD_REPOSITORY } from './domain/leaderboard.repository.port';
import { MongooseLeaderboardRepository } from './infrastructure/mongoose-leaderboard.repository';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [LeaderboardController],
  providers: [
    LeaderboardService,
    {
      provide: LEADERBOARD_REPOSITORY,
      useClass: MongooseLeaderboardRepository,
    },
  ],
})
export class LeaderboardModule {}
