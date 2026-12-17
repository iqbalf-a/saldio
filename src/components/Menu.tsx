import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ListGroup } from "./ListGroup";
import { TABULAR } from "./Section";
import { useDarkColor } from "../lib/darkColors";

/** Kelompok menu: judul abu kecil + baris rata penuh dengan garis pemisah. */
export function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mt-2">
      <Text className="pb-1 pt-4 font-sans-semibold text-[13px] text-saldio-muted dark:text-saldio-dark-muted">{title}</Text>
      <ListGroup flush inset={0}>
        {children}
      </ListGroup>
    </View>
  );
}

export function MenuRow({
  icon,
  label,
  onPress,
  value,
  right,
  tone = "default",
  accessibilityLabel,
  disabled,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  /** Tanpa onPress = baris info saja (tanpa panah). */
  onPress?: () => void;
  disabled?: boolean;
  /** Nilai/status di kanan (mis. "Aktif", "Gelap"). */
  value?: string;
  /** Pengganti panah kanan (mis. tombol sinkron). */
  right?: React.ReactNode;
  tone?: "default" | "muted" | "danger";
  accessibilityLabel?: string;
}) {
  const soft = useDarkColor("soft");
  const muted = useDarkColor("muted");
  const red = useDarkColor("red");
  const iconColor = tone === "danger" ? red : tone === "muted" ? muted : soft;
  const textClass =
    tone === "danger"
      ? "text-saldio-red dark:text-saldio-dark-red"
      : tone === "muted"
        ? "text-saldio-muted dark:text-saldio-dark-muted"
        : "text-saldio-ink dark:text-saldio-dark-ink";
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress || disabled}
      accessibilityLabel={accessibilityLabel}
      style={disabled ? { opacity: 0.5 } : undefined}
      className="min-h-[56px] flex-row items-center gap-4 px-5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
    >
      <Ionicons name={icon} size={22} color={iconColor} />
      <Text className={`flex-1 font-sans text-[15.5px] ${textClass}`}>{label}</Text>
      {value ? <Text style={TABULAR} className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">{value}</Text> : null}
      {right ?? (tone === "danger" || !onPress ? null : <Ionicons name="chevron-forward" size={18} color={muted} />)}
    </Pressable>
  );
}
