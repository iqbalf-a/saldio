import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { badgeForWallet } from "../lib/templates";
import { useTheme } from "./ThemeProvider";
import { useDarkColor } from "../lib/darkColors";
import type { WalletTemplateKey, WalletType } from "../lib/types";

interface Props {
  name: string;
  template: WalletTemplateKey;
  type?: WalletType;
  size?: number;
}

/**
 * Lingkaran netral berisi inisial bank; tunai & emas memakai ikon garis.
 * Sengaja tanpa warna merek supaya daftar tetap tenang.
 */
export function WalletBadge({ name, template, type, size = 40 }: Props) {
  const { isDark } = useTheme();
  const soft = useDarkColor("soft");
  const circle = "items-center justify-center rounded-full bg-saldio-bg dark:bg-saldio-dark-bg";
  if (type === "gold" || type === "cash" || (template === "custom" && type !== "bank")) {
    return (
      <View className={circle} style={{ width: size, height: size }}>
        <Ionicons name={type === "gold" ? "server-outline" : "cash-outline"} size={size * 0.46} color={soft} />
      </View>
    );
  }
  const badge = badgeForWallet(name, template, isDark);
  return (
    <View className={circle} style={{ width: size, height: size }}>
      <Text className="font-sans-semibold" style={{ color: soft, fontSize: size * 0.34 }}>
        {badge.initials}
      </Text>
    </View>
  );
}
