import { useCallback, useEffect } from 'react';
import type { CreateMatchHistoryDto } from '@caro/shared';
import { historyService } from '../services/history.service';
import { useHistoryStore } from '../store/history.store';

export function useHistory() {
  const matches = useHistoryStore((state) => state.matches);
  const prependMatch = useHistoryStore((state) => state.prependMatch);
  const replaceMatch = useHistoryStore((state) => state.replaceMatch);
  const setMatches = useHistoryStore((state) => state.setMatches);
  const clearMatches = useHistoryStore((state) => state.clearMatches);

  const refreshHistory = useCallback(() => {
    void historyService
      .fetchHistory()
      .then(setMatches)
      .catch(() => undefined);
  }, [setMatches]);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  const addMatch = (item: CreateMatchHistoryDto) => {
    const record = historyService.createMatchRecord(item);
    prependMatch(record);
    void historyService
      .saveMatch(item)
      .then((savedRecord) => {
        if (savedRecord) replaceMatch(record.id, savedRecord);
      })
      .catch(() => undefined);
  };

  const clearHistory = async () => {
    await historyService.clearHistory();
    clearMatches();
  };

  return {
    matches,
    addMatch,
    refreshHistory,
    clearHistory,
  };
}
