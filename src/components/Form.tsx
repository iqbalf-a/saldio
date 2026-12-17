import React from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDarkColor } from "../lib/darkColors";

/** Kotak isian bergaris tipis — gabungkan dengan padding/tinggi sesuai kebutuhan. */
export const INPUT_BOX = "rounded-[10px] border border-saldio-border dark:border-saldio-dark-border";

/** Label di atas kolom isian. */
export function FieldLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Text className={`mb-2 font-sans-medium text-[13.5px] text-saldio-soft dark:text-saldio-dark-soft ${className}`}>
      {children}
    </Text>
  );
}

/** Tab bergaris bawah (mis. Pengeluaran / Pemasukan). */
export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View className="-mx-5 flex-row border-b border-saldio-border px-5 dark:border-saldio-dark-border">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`mr-6 pb-2.5 pt-1 ${active ? "border-b-2 border-saldio-blue dark:border-saldio-dark-blue" : ""}`}
            style={{ marginBottom: -1 }}
          >
            <Text
              className={`font-sans-medium text-[15px] ${
                active ? "text-saldio-ink dark:text-saldio-dark-ink" : "text-saldio-muted dark:text-saldio-dark-muted"
              }`}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Chip pilihan bergaris; terpilih = garis & teks biru. Bisa diberi elemen di depan (ikon/badge). */
export function ChoiceChip({
  label,
  active,
  onPress,
  leading,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  leading?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={`flex-row items-center gap-1.5 rounded-full border py-1.5 active:opacity-70 ${leading ? "pl-1.5 pr-3.5" : "px-3.5"} ${
        active
          ? "border-saldio-blue bg-saldio-sky dark:border-saldio-dark-blue dark:bg-saldio-dark-sky"
          : "border-saldio-border dark:border-saldio-dark-border"
      }`}
    >
      {leading}
      <Text
        className={`font-sans-medium text-[13.5px] ${
          active ? "text-saldio-blue dark:text-saldio-dark-blue" : "text-saldio-soft dark:text-saldio-dark-soft"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Catatan kecil abu dengan ikon — pengganti kotak info berwarna. */
export function Note({
  icon = "information-circle-outline",
  children,
  tone = "muted",
  className = "",
}: {
  icon?: string;
  children: React.ReactNode;
  tone?: "muted" | "danger" | "success";
  className?: string;
}) {
  const muted = useDarkColor("muted");
  const red = useDarkColor("red");
  const green = useDarkColor("green");
  const color = tone === "danger" ? red : tone === "success" ? green : muted;
  const text =
    tone === "danger"
      ? "text-saldio-red dark:text-saldio-dark-red"
      : tone === "success"
        ? "text-saldio-green dark:text-saldio-dark-green"
        : "text-saldio-muted dark:text-saldio-dark-muted";
  return (
    <View className={`flex-row items-start gap-2 ${className}`}>
      <Ionicons name={icon as never} size={15} color={color} style={{ marginTop: 1 }} />
      <Text className={`flex-1 font-sans text-[13px] leading-[18px] ${text}`}>{children}</Text>
    </View>
  );
}

/** Saklar dengan warna aksen. */
export function FormSwitch({ value, onValueChange }: { value: boolean; onValueChange: (v: boolean) => void }) {
  const blue = useDarkColor("blue");
  const border = useDarkColor("border");
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ true: blue, false: border }}
      thumbColor="#FFFFFF"
      {...({ activeThumbColor: "#FFFFFF" } as object)}
    />
  );
}
