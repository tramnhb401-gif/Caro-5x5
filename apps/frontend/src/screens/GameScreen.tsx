import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CaroBoard2D } from '../components/game/CaroBoard2D';
import { useGame } from '../hooks/useGame';
import { useTheme } from '../theme/ThemeProvider';
import { NEON_PRESETS, type NeonColorId } from '../theme/tokens';

export function GameScreen() {
  const router = useRouter();
  const { mode: themeMode, toggleTheme } = useTheme();
  const isDark = themeMode === 'dark';
  const [neonColor, setNeonColor] = useState<NeonColorId>('cyan');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const {
    board,
    currentTurn,
    humanPlayer,
    mode,
    difficulty,
    isAiThinking,
    result,
    makeMove,
    resetGame,
  } = useGame();

  const isGameOver = result.status !== 'PLAYING';
  const didPlayerWin =
    result.status === 'WIN' &&
    (mode === 'PVP_LOCAL' || result.winner === humanPlayer);
  const didPlayerLose =
    result.status === 'WIN' && mode === 'PVE' && result.winner !== humanPlayer;

  const turnBadgeStyle =
    currentTurn === 'X'
      ? 'bg-rose-100 text-rose-600'
      : 'bg-blue-100 text-blue-600';

  const { width, height } = useWindowDimensions();
  const isLandscapeDesktop = width >= 900;
  const isCompactHeight = height < 760;

  // Trên máy tính màn hình ngang (Windows/Mac), xếp bàn cờ bên trái & bảng điều khiển bên phải
  // để tận dụng chiều ngang và không bao giờ che mất nút Trang chủ / Chơi lại trên màn hình thấp
  const boardSize = isLandscapeDesktop
    ? Math.max(260, Math.min(height - 32, width - 360, 580))
    : Math.max(
        260,
        Math.min(
          width - (width < 420 ? 16 : 32),
          height - (isCompactHeight ? 245 : 285),
          520,
        ),
      );

  const modeLabel =
    mode === 'PVE' ? `Đấu với AI (${difficulty})` : 'Chơi 2 người';

  const statusBanner = didPlayerWin ? (
    <View className="w-full rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 shadow-sm">
      <Text className="text-center text-sm font-bold text-emerald-700 sm:text-base">
        {mode === 'PVE'
          ? '🎉 Chúc mừng! Bạn đã chiến thắng!'
          : `🎉 Chúc mừng! Người chơi ${result.winner} chiến thắng!`}
      </Text>
    </View>
  ) : didPlayerLose ? (
    <View className="w-full rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 shadow-sm">
      <Text className="text-center text-sm font-semibold text-rose-700 sm:text-base">
        Bạn đã làm tốt rồi, chúc bạn may mắn lần sau!
      </Text>
    </View>
  ) : result.status === 'DRAW' ? (
    <View className="w-full rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 shadow-sm">
      <Text className="text-center text-sm font-bold text-amber-700 sm:text-base">
        Hòa cờ! Không còn ô trống
      </Text>
    </View>
  ) : isAiThinking ? (
    <View className="rounded-full bg-sky-100 px-5 py-2 shadow-sm">
      <Text className="text-center text-sm font-bold text-sky-700 sm:text-base">
        AI đang suy nghĩ...
      </Text>
    </View>
  ) : (
    <View className="flex-row items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 shadow-sm">
      <Text className="text-sm font-medium text-slate-600 sm:text-base">
        {mode === 'PVE'
          ? currentTurn === humanPlayer
            ? 'Lượt của bạn:'
            : 'Lượt của AI:'
          : 'Lượt hiện tại:'}
      </Text>
      <Text
        className={`rounded-md px-2.5 py-0.5 text-sm font-bold sm:text-base ${turnBadgeStyle}`}
      >
        {currentTurn}
      </Text>
    </View>
  );

  const controlsBar = (
    <View className="flex-row flex-wrap items-center justify-center gap-1.5">
      {NEON_PRESETS.map((preset) => {
        const active = neonColor === preset.id;
        return (
          <TouchableOpacity
            key={preset.id}
            onPress={() => setNeonColor(preset.id)}
            activeOpacity={0.8}
            className={`flex-row items-center gap-1.5 rounded-full border px-2.5 py-1 ${
              active
                ? 'border-slate-800 bg-slate-900'
                : 'border-slate-200 bg-white'
            }`}
          >
            <View
              style={{ backgroundColor: preset.swatch }}
              className="h-3 w-3 rounded-full"
            />
            <Text
              className={`text-xs font-semibold ${
                active ? 'text-white' : 'text-slate-600'
              }`}
            >
              {preset.label}
            </Text>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        onPress={() => setSoundEnabled((prev) => !prev)}
        activeOpacity={0.8}
        className="rounded-full border border-slate-200 bg-white px-2.5 py-1"
      >
        <Text className="text-xs font-semibold text-slate-700">
          {soundEnabled ? '🔊 ASMR' : '🔇 Tắt tiếng'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={toggleTheme}
        activeOpacity={0.8}
        className={`rounded-full border px-2.5 py-1 ${
          isDark
            ? 'border-slate-700 bg-slate-900'
            : 'border-slate-200 bg-white'
        }`}
      >
        <Text
          className={`text-xs font-semibold ${isDark ? 'text-amber-300' : 'text-slate-700'}`}
        >
          {isDark ? '☀️ Sáng' : '🌙 Tối'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const actionButtons = (
    <View className="w-full flex-row justify-center gap-3">
      <TouchableOpacity
        onPress={() => router.replace('/')}
        activeOpacity={0.8}
        className="flex-1 items-center rounded-xl border border-slate-300 bg-white px-4 py-3 shadow-sm"
      >
        <Text className="text-sm font-semibold text-slate-700 sm:text-base">
          Trang chủ
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={resetGame}
        activeOpacity={0.8}
        className="flex-1 items-center rounded-xl bg-slate-900 px-4 py-3 shadow-sm"
      >
        <Text className="text-sm font-semibold text-white sm:text-base">
          {isGameOver ? 'Ván mới' : 'Chơi lại'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView
      className={`flex-1 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}
      style={{ flex: 1, minHeight: 0 }}
      contentContainerStyle={{
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
      }}
    >
      {isLandscapeDesktop ? (
        <View className="flex-row items-center justify-center gap-7">
          <View
            className={isAiThinking ? 'opacity-90' : 'opacity-100'}
            style={{ width: boardSize, height: boardSize }}
          >
            <CaroBoard2D
              board={board}
              winningLine={result.winningLine}
              neonColor={neonColor}
              boardSize={boardSize}
              soundEnabled={soundEnabled}
              showFireworks={didPlayerWin}
              disabled={isGameOver || isAiThinking}
              onCellPress={(index) => void makeMove(index)}
            />
          </View>

          <View className="w-[290px] items-center gap-4">
            <View className="items-center">
              <Text
                className={`text-3xl font-bold tracking-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
              >
                Caro 15x15
              </Text>
              <Text
                className={`mt-1 text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
              >
                {modeLabel}
              </Text>
            </View>

            {statusBanner}
            {controlsBar}
            {actionButtons}
          </View>
        </View>
      ) : (
        <View className="w-full max-w-xl items-center gap-2.5">
          <View className="items-center">
            <Text
              className={`${isCompactHeight ? 'text-2xl' : 'text-3xl'} font-bold tracking-tight ${isDark ? 'text-slate-100' : 'text-slate-800'}`}
            >
              Caro 15x15
            </Text>
            <Text
              className={`mt-0.5 text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}
            >
              {modeLabel}
            </Text>
          </View>

          {statusBanner}
          {controlsBar}

          <View
            className={isAiThinking ? 'opacity-90' : 'opacity-100'}
            style={{ width: boardSize, height: boardSize }}
          >
            <CaroBoard2D
              board={board}
              winningLine={result.winningLine}
              neonColor={neonColor}
              boardSize={boardSize}
              soundEnabled={soundEnabled}
              showFireworks={didPlayerWin}
              disabled={isGameOver || isAiThinking}
              onCellPress={(index) => void makeMove(index)}
            />
          </View>

          <View className="mt-1 w-full max-w-xs">{actionButtons}</View>
        </View>
      )}
    </ScrollView>
  );
}