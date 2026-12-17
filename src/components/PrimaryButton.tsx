import React from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "gold";
}

export function PrimaryButton({ label, onPress, disabled, loading, variant = "primary" }: Props) {
  // Satu warna aksen untuk semua tombol utama; varian "gold" dipertahankan agar pemanggil lama tetap jalan.
  void variant;
  const bg = disabled ? "bg-saldio-bg dark:bg-saldio-dark-border" : "bg-saldio-blue dark:bg-saldio-dark-blue";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`h-12 items-center justify-center rounded-[10px] ${bg} active:opacity-80`}
    >
      {loading ? (
        <ActivityIndicator color="white" />
      ) : (
        <Text
          className={`font-sans-semibold text-[15px] ${
            disabled ? "text-saldio-muted dark:text-saldio-dark-muted" : "text-white dark:text-saldio-dark-bg"
          }`}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
