import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true, collection: 'ai_models' })
export class AiModel {
  @Prop({ required: true, unique: true })
  version: string; // vd: "rl-v1.0.0"

  @Prop({ required: true })
  algorithm: string; // "PPO" | "AlphaZero-Lite" | "DQN"

  @Prop({ required: true })
  weightsPath: string; // "/models/caro15_v1.onnx"

  @Prop({ default: 1000 })
  benchmarkElo: number;

  @Prop({ default: false })
  isActive: boolean;
}

export const AiModelSchema = SchemaFactory.createForClass(AiModel);