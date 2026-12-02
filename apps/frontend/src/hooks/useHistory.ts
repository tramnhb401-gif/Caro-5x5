import { useEffect, useState } from 'react';
import { MatchHistoryItem } from '@caro/shared';
import { historyService } from '../services/history.service';
import { useHistoryStore } from '../store/history.store';

export function useHistory() {
  const [historyError, setHistoryError] = useState<string | null>(null);

  const matches = useHistoryStore((state) => state.matches);
  const prependMatch = useHistoryStore((state) => state.prependMatch);
  const replaceMatch = useHistoryStore((state) => state.replaceMatch);
  const setMatches = useHistoryStore((state) => state.setMatches);
  const clearMatches = useHistoryStore((state) => state.clearMatches);

  // 1. Tải lịch sử trận đấu
  useEffect(() => {
    let isMounted = true;

    void historyService
      .fetchHistory()
      .then((data) => {
        if (!isMounted) return;

        setMatches(data);
        setHistoryError(null);
      })
      .catch((error: unknown) => {
        console.error('[useHistory] Failed to fetch history:', error);

        if (!isMounted) return;

        setHistoryError('Không thể tải lịch sử trận đấu. Vui lòng thử lại.');
      });

    return () => {
      isMounted = false;
    };
  }, [setMatches]);

  // 2. Thêm trận đấu mới
  const addMatch = (item: Omit<MatchHistoryItem, 'id' | 'playedAt'>) => {
    const record = historyService.createMatchRecord(item);

    // Hiển thị trận đấu ngay trên giao diện
    prependMatch(record);

    void historyService
      .saveMatch(item)
      .then((savedRecord) => {
        if (savedRecord) {
          replaceMatch(record.id, savedRecord);
          setHistoryError(null);
        }
      })
      .catch((error: unknown) => {
        console.error('[useHistory] Failed to save match:', error);

        setHistoryError(
          'Lưu trận đấu thất bại. Trận đấu hiện chỉ được hiển thị tạm thời và chưa được xác nhận lưu lên máy chủ.',
        );
      });
  };

  // 3. Xóa lịch sử trận đấu
  const clearHistory = async () => {
    try {
      await historyService.clearHistory();

      clearMatches();
      setHistoryError(null);
    } catch (error: unknown) {
      console.error('[useHistory] Failed to clear history:', error);

      setHistoryError('Không thể xóa lịch sử trên máy chủ. Vui lòng thử lại.');

      throw error;
    }
  };

  return {
    matches,
    addMatch,
    clearHistory,
    historyError,
  };
}
