import React from "react";
import { Pressable, Text, View } from "react-native";

/**
 * Pita abu tipis pemisah antar bagian di halaman berlatar putih.
 * Selebar layar: membatalkan padding horizontal layar (px-5).
 */
export function Band({ className = "" }: { className?: string }) {
  return <View className={`-mx-5 h-2 bg-saldio-bg dark:bg-saldio-dark-bg ${className}`} />;
}

/** Judul bagian + tautan aksi opsional di kanan (mis. "Lihat semua"). */
export function SectionHeader({
  title,
  action,
  onAction,
  actionLabel,
  className = "",
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  /** Label aksesibilitas tautan bila teksnya kurang jelas. */
  actionLabel?: string;
  className?: string;
}) {
  return (
    <View className={`flex-row items-center justify-between pb-1.5 pt-4 ${className}`}>
      <Text className="font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">{title}</Text>
      {action ? (
        <Pressable hitSlop={8} onPress={onAction} accessibilityLabel={actionLabel ?? action} className="active:opacity-60">
          <Text className="font-sans-medium text-[14px] text-saldio-blue dark:text-saldio-dark-blue">{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Chip filter bergaris; terpilih = garis & teks biru. */
export function FilterChip({
  label,
  active,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      className={`rounded-full border px-3.5 py-1.5 active:opacity-70 ${
        active
          ? "border-saldio-blue dark:border-saldio-dark-blue"
          : "border-saldio-border dark:border-saldio-dark-border"
      }`}
    >
      <Text
        className={`font-sans-medium text-[13px] ${
          active ? "text-saldio-blue dark:text-saldio-dark-blue" : "text-saldio-soft dark:text-saldio-dark-soft"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Angka rata kolom (lebar digit sama) untuk nominal. */
export const TABULAR = { fontVariant: ["tabular-nums" as const] };
