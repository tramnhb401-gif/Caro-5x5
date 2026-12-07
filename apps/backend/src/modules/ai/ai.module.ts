import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiController } from './presentation/ai.controller';
import { GetAiMoveUseCase } from './application/get-ai-move.use-case';
import { AI_MODEL_REPOSITORY } from './domain/ai-model.repository.port';
import { MongooseAiModelRepository } from './infrastructure/mongoose-ai-model.repository';
import { AiModel, AiModelSchema } from './schemas/ai-model.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AiModel.name, schema: AiModelSchema }]),
  ],
  controllers: [AiController],
  providers: [
    GetAiMoveUseCase,
    {
      provide: AI_MODEL_REPOSITORY,
      useClass: MongooseAiModelRepository,
    },
  ],
  exports: [GetAiMoveUseCase],
})
export class AiModule {}
