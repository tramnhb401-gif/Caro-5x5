import { MatchHistoryItem } from '@caro/shared';
import type { CreateMatchHistoryDto } from '@caro/shared';
import { httpClient } from '../core/http/client';
import { mapMatchHistoryDtoToDomain } from '../mappers/history.mapper';
import { MatchHistoryDto } from '../types/history.dto';

// Kiểm tra cấu hình API
const hasRemoteApi = () => Boolean(process.env.EXPO_PUBLIC_API_URL?.trim());

// Không cho phép âm thầm bỏ qua API
const ensureRemoteApi = () => {
  if (!hasRemoteApi()) {
    throw new Error(
      'EXPO_PUBLIC_API_URL chưa được cấu hình. Không thể đồng bộ lịch sử lên máy chủ.',
    );
  }
};

export const historyService = {
  // Tạo bản ghi trận đấu tạm thời trên Frontend
  createMatchRecord(item: CreateMatchHistoryDto): MatchHistoryItem {
    const dto: MatchHistoryDto = {
      ...item,
      id: `match_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playedAt: new Date().toISOString(),
    };

    return mapMatchHistoryDtoToDomain(dto);
  },

  // Lấy lịch sử từ Backend
  async fetchHistory(): Promise<MatchHistoryItem[]> {
    ensureRemoteApi();

    const dtos = await httpClient.get<MatchHistoryDto[]>('/api/v1/history');

    return dtos.map(mapMatchHistoryDtoToDomain);
  },

  // Lưu trận đấu lên Backend
  async saveMatch(item: CreateMatchHistoryDto): Promise<MatchHistoryItem> {
    ensureRemoteApi();

    const dto = await httpClient.post<MatchHistoryDto, CreateMatchHistoryDto>(
      '/api/v1/history',
      item,
    );

    return mapMatchHistoryDtoToDomain(dto);
  },

  // Xóa lịch sử trên Backend
  async clearHistory(): Promise<void> {
    ensureRemoteApi();

    await httpClient.delete('/api/v1/history');
  },
};
