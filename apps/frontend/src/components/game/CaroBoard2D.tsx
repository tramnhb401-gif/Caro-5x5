import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { BOARD_SIZE, type CellValue } from '@caro/shared';
import { NEON_PRESETS, type NeonColorId } from '../../theme/tokens';
import { playKeycapAsmr } from '../../helpers/sound.helper';

interface CaroBoard2DProps {
  board: CellValue[];
  winningLine: number[];
  neonColor: NeonColorId;
  boardSize?: number;
  soundEnabled?: boolean;
  showFireworks?: boolean;
  disabled?: boolean;
  onCellPress: (index: number) => void;
}

const RGB_STEPS = [
  '#00e5ff',
  '#38bdf8',
  '#818cf8',
  '#c084fc',
  '#f472b6',
  '#fb7185',
  '#fbbf24',
  '#34d399',
];

interface KeycapCellProps {
  value: CellValue;
  isWinning: boolean;
  isLastMove: boolean;
  disabled: boolean;
  pieceFontSize: number;
  onPress: () => void;
}

const KeycapCell = memo(function KeycapCell({
  value,
  isWinning,
  isLastMove,
  disabled,
  pieceFontSize,
  onPress,
}: KeycapCellProps) {
  const pressY = useSharedValue(value ? 2 : 0);
  const pieceScale = useSharedValue(value ? 1 : 0.2);

  useEffect(() => {
    if (value) {
      // Hiệu ứng nhấn phím cơ lún sâu rồi nảy nhẹ về vị trí lõm
      pressY.value = withSequence(
        withTiming(3.5, { duration: 70 }),
        withSpring(2, { damping: 14, stiffness: 260 }),
      );
      pieceScale.value = 0.2;
      pieceScale.value = withSpring(1, { damping: 12, stiffness: 260 });
    } else {
      pressY.value = withTiming(0, { duration: 120 });
      pieceScale.value = 0.2;
    }
  }, [value, pressY, pieceScale]);

  const keyStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressY.value }],
  }));

  const pieceStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pieceScale.value }],
  }));

  const bgColor = isWinning
    ? '#bbf7d0'
    : value === 'X'
      ? '#ffe4e6'
      : value === 'O'
        ? '#dbeafe'
        : '#ffffff';

  const borderBottomColor = isWinning
    ? '#34d399'
    : value === 'X'
      ? '#fda4af'
      : value === 'O'
        ? '#93c5fd'
        : '#e2e8f0';

  const pieceTextClass = value === 'X' ? 'text-rose-600' : 'text-blue-600';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      className="flex-1 aspect-square"
    >
      {/* NativeWind v4 không tự wrap Reanimated Animated.View -> dùng style trực tiếp cho keycap */}
      <Animated.View
        style={[
          keyStyle,
          {
            flex: 1,
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 5,
            backgroundColor: bgColor,
            borderWidth: isLastMove ? 2 : 0.5,
            borderColor: isLastMove ? '#facc15' : '#f1f5f9',
            borderBottomWidth: value ? 1.5 : 3.5,
            borderBottomColor: isLastMove ? '#facc15' : borderBottomColor,
          },
        ]}
      >
        {value && (
          <Animated.View style={pieceStyle}>
            <Text
              className={`font-black ${pieceTextClass}`}
              style={{
                fontSize: pieceFontSize,
                lineHeight: Math.round(pieceFontSize * 1.15),
              }}
            >
              {value}
            </Text>
          </Animated.View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
});

const FIREWORK_BURSTS = [
  { cx: 28, cy: 30, color: '#fb7185', delay: 0 },
  { cx: 72, cy: 28, color: '#38bdf8', delay: 250 },
  { cx: 50, cy: 52, color: '#fbbf24', delay: 500 },
  { cx: 34, cy: 68, color: '#34d399', delay: 750 },
  { cx: 68, cy: 66, color: '#c084fc', delay: 1000 },
];

function FireworkDot({
  cx,
  cy,
  angle,
  dist,
  color,
  delay,
}: {
  cx: number;
  cy: number;
  angle: number;
  dist: number;
  color: string;
  delay: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }),
        -1,
        false,
      ),
    );
  }, [delay, progress]);

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const dx = Math.cos(angle) * dist * p;
    const dy = Math.sin(angle) * dist * p + 22 * p * p;
    return {
      opacity: p < 0.75 ? 1 : (1 - p) * 4,
      transform: [
        { translateX: dx },
        { translateY: dy },
        { scale: 1 - p * 0.5 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        animStyle,
        {
          position: 'absolute',
          left: `${cx}%`,
          top: `${cy}%`,
          width: 9,
          height: 9,
          borderRadius: 5,
          backgroundColor: color,
        },
      ]}
    />
  );
}

function FireworksOverlay() {
  const dots = useMemo(() => {
    const items: Array<{
      key: string;
      cx: number;
      cy: number;
      angle: number;
      dist: number;
      color: string;
      delay: number;
    }> = [];
    FIREWORK_BURSTS.forEach((burst, bIdx) => {
      const rays = 8;
      for (let r = 0; r < rays; r++) {
        items.push({
          key: `${bIdx}-${r}`,
          cx: burst.cx,
          cy: burst.cy,
          angle: (r / rays) * Math.PI * 2,
          dist: 52 + (r % 2) * 18,
          color: burst.color,
          delay: burst.delay,
        });
      }
    });
    return items;
  }, []);

  return (
    <View
      pointerEvents="none"
      className="absolute inset-0 overflow-hidden rounded-3xl"
    >
      {dots.map((d) => (
        <FireworkDot
          key={d.key}
          cx={d.cx}
          cy={d.cy}
          angle={d.angle}
          dist={d.dist}
          color={d.color}
          delay={d.delay}
        />
      ))}
    </View>
  );
}

export function CaroBoard2D({
  board,
  winningLine,
  neonColor,
  boardSize,
  soundEnabled = true,
  showFireworks = false,
  disabled = false,
  onCellPress,
}: CaroBoard2DProps) {
  const [rgbIndex, setRgbIndex] = useState(0);
  const [lastMoveIndex, setLastMoveIndex] = useState<number | null>(null);
  const prevBoardRef = useRef<CellValue[]>(board);

  // Chế độ đèn LED RGB chuyển màu mượt
  useEffect(() => {
    if (neonColor !== 'rgb') return;
    const timer = setInterval(() => {
      setRgbIndex((i) => (i + 1) % RGB_STEPS.length);
    }, 380);
    return () => clearInterval(timer);
  }, [neonColor]);

  // Phát âm thanh ASMR + đánh dấu ô vừa đánh mỗi khi có nước đi mới
  useEffect(() => {
    const prev = prevBoardRef.current;
    const hasAnyStone = board.some((c) => c !== null);
    let newlyPlaced = false;

    if (!hasAnyStone) {
      setLastMoveIndex(null);
    } else {
      for (let i = 0; i < board.length; i++) {
        if (board[i] !== null && prev[i] === null) {
          setLastMoveIndex(i);
          newlyPlaced = true;
          break;
        }
      }
    }
    prevBoardRef.current = board;

    if (newlyPlaced && soundEnabled) {
      playKeycapAsmr();
    }
  }, [board, soundEnabled]);

  const activeNeon =
    neonColor === 'rgb'
      ? RGB_STEPS[rgbIndex]
      : (NEON_PRESETS.find((p) => p.id === neonColor)?.swatch ?? '#00e5ff');

  const winningSet = useMemo(() => new Set(winningLine), [winningLine]);
  const pieceFontSize = boardSize
    ? Math.max(10, Math.min(18, Math.round(boardSize / 28)))
    : 15;
  const isCompactBoard = boardSize !== undefined && boardSize < 420;

  return (
    <View
      className="w-full aspect-square rounded-3xl border border-slate-100 bg-white shadow-lg"
      style={{
        padding: isCompactBoard ? 6 : 10,
        shadowColor: activeNeon,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.45,
        shadowRadius: 16,
        elevation: 8,
      }}
    >
      {/* Tấm LED Neon nằm dưới các khe giữa 225 phím trắng */}
      <View
        className="flex-1 rounded-[14px]"
        style={{
          backgroundColor: activeNeon,
          gap: isCompactBoard ? 1.5 : 2.5,
          padding: isCompactBoard ? 2 : 3,
        }}
      >
        {Array.from({ length: BOARD_SIZE }, (_, row) => (
          <View
            key={row}
            className="flex-1 flex-row"
            style={{ gap: isCompactBoard ? 1.5 : 2.5 }}
          >
            {Array.from({ length: BOARD_SIZE }, (_, col) => {
              const index = row * BOARD_SIZE + col;
              const value = board[index];
              return (
                <KeycapCell
                  key={index}
                  value={value}
                  isWinning={winningSet.has(index)}
                  isLastMove={lastMoveIndex === index}
                  disabled={disabled || value !== null}
                  pieceFontSize={pieceFontSize}
                  onPress={() => onCellPress(index)}
                />
              );
            })}
          </View>
        ))}
      </View>

      {showFireworks && <FireworksOverlay />}
    </View>
  );
}
