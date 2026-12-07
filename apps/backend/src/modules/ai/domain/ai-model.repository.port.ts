export const AI_MODEL_REPOSITORY = Symbol('AI_MODEL_REPOSITORY');

export interface AiModelRecord {
  version: string;
  algorithm: string;
  weightsPath: string;
  benchmarkElo: number;
  isActive: boolean;
}

export interface IAiModelRepository {
  upsertActiveModel(model: Omit<AiModelRecord, 'isActive'>): Promise<AiModelRecord>;
  findAll(): Promise<AiModelRecord[]>;
}
