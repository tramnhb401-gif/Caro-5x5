import React from 'react';
import { Text, TouchableOpacity } from 'react-native';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
}: AppButtonProps) {
  const box =
    variant === 'primary'
      ? 'bg-slate-900 border-slate-900'
      : 'bg-white border-slate-300';
  const text = variant === 'primary' ? 'text-white' : 'text-slate-700';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      className={`rounded-xl border px-5 py-3 shadow-sm ${box} ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className={`text-center text-base font-semibold ${text}`}>{label}</Text>
    </TouchableOpacity>
  );
}