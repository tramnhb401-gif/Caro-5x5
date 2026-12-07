import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
import { HistoryModule } from '../history/history.module';
import { MatchService } from './application/match.service';
import { MATCH_REPOSITORY } from './domain/match.repository.port';
import { MongooseMatchRepository } from './infrastructure/mongoose-match.repository';
import { MatchController } from './presentation/match.controller';
import { Match, MatchSchema } from './schemas/match.schema';

@Module({
  imports: [
    AuthModule,
    AiModule,
    HistoryModule,
    MongooseModule.forFeature([{ name: Match.name, schema: MatchSchema }]),
  ],
  controllers: [MatchController],
  providers: [
    MatchService,
    {
      provide: MATCH_REPOSITORY,
      useClass: MongooseMatchRepository,
    },
  ],
  exports: [MatchService],
})
export class MatchModule {}
