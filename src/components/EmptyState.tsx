import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDarkColor } from "../lib/darkColors";

function outline(name: string): string {
  if (name.endsWith("-outline")) return name;
  const glyphs = (Ionicons as unknown as { glyphMap?: Record<string, number> }).glyphMap;
  return glyphs && `${name}-outline` in glyphs ? `${name}-outline` : name;
}

interface Props {
  icon: string;
  iconColor?: string;
  iconBackground?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: "primary" | "gold";
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function EmptyState({
  icon,
  iconColor: iconColorProp,
  iconBackground: iconBackgroundProp,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = "primary",
  secondaryLabel,
  onSecondary,
}: Props) {
  const blue = useDarkColor("blue");
  const muted = useDarkColor("muted");
  // Warna ikon/latar kustom diabaikan: keadaan kosong selalu netral.
  void iconColorProp;
  void iconBackgroundProp;
  void actionVariant;
  return (
    <View className="items-center px-8 py-12">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-saldio-bg dark:bg-saldio-dark-bg">
        <Ionicons name={outline(icon) as never} size={28} color={muted} />
      </View>
      <Text className="mt-4 text-center font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">{title}</Text>
      <Text className="mt-1.5 text-center font-sans text-[14px] leading-5 text-saldio-muted dark:text-saldio-dark-muted">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          className="mt-6 h-11 items-center justify-center rounded-[10px] bg-saldio-blue px-6 active:opacity-80 dark:bg-saldio-dark-blue"
        >
          <Text className="font-sans-semibold text-[14.5px] text-white dark:text-saldio-dark-bg">{actionLabel}</Text>
        </Pressable>
      ) : null}
      {secondaryLabel && onSecondary ? (
        <Pressable onPress={onSecondary} className="mt-4 flex-row items-center gap-1 active:opacity-70">
          <Ionicons name="document-text-outline" size={15} color={blue} />
          <Text className="font-sans-semibold text-[14px] text-saldio-blue dark:text-saldio-dark-blue">{secondaryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
