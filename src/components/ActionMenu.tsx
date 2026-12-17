import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDarkColor } from "../lib/darkColors";

export interface ActionMenuItem {
  label: string;
  icon: string;
  destructive?: boolean;
  onPress: () => void;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  items: ActionMenuItem[];
}

/** Menu aksi (dibuka tombol "⋯") — lembar pilihan di bagian bawah layar. */
function outline(name: string): string {
  if (name.endsWith("-outline")) return name;
  const glyphs = (Ionicons as unknown as { glyphMap?: Record<string, number> }).glyphMap;
  return glyphs && `${name}-outline` in glyphs ? `${name}-outline` : name;
}

export function ActionMenu({ visible, onClose, items }: Props) {
  const iconColor = useDarkColor("soft");
  const dangerColor = useDarkColor("red");

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={onClose}>
        <Pressable onPress={() => {}} className="rounded-t-2xl bg-white pb-6 pt-2 dark:bg-saldio-dark-card">
          <View className="mb-1 items-center py-1.5">
            <View className="h-1 w-9 rounded-full bg-saldio-border dark:bg-saldio-dark-border" />
          </View>
          {items.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => {
                onClose();
                item.onPress();
              }}
              className="min-h-[52px] flex-row items-center gap-4 px-5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
            >
              <Ionicons name={outline(item.icon) as never} size={21} color={item.destructive ? dangerColor : iconColor} />
              <Text
                className={`font-sans text-[15.5px] ${
                  item.destructive ? "text-saldio-red dark:text-saldio-dark-red" : "text-saldio-ink dark:text-saldio-dark-ink"
                }`}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
          <View className="mx-5 mt-2 h-px bg-saldio-border dark:bg-saldio-dark-border" />
          <Pressable onPress={onClose} className="min-h-[52px] items-center justify-center px-5 active:opacity-70">
            <Text className="font-sans-medium text-[15.5px] text-saldio-soft dark:text-saldio-dark-soft">Batal</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
