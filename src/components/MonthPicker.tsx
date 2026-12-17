import React, { useState } from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatMonthLabel } from "../lib/format";
import { useDarkColor } from "../lib/darkColors";

interface Props {
  /** "2026-07" */
  value: string;
  /** Daftar bulan yang tersedia (dari data transaksi), terbaru dulu */
  options: string[];
  onChange: (yearMonth: string) => void;
}

/** Dropdown filter bulan ("Juli 2026 ⌄") dengan modal pilihan. */
export function MonthPicker({ value, options, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const list = options.length > 0 ? options : [value];
  const blue = useDarkColor("blue");
  return (
    <>
      <Pressable
        hitSlop={6}
        onPress={() => setOpen(true)}
        accessibilityLabel={`Bulan: ${formatMonthLabel(value)}`}
        className="flex-row items-center gap-1 rounded-full border border-saldio-blue px-3.5 py-1.5 active:opacity-70 dark:border-saldio-dark-blue"
      >
        <Text className="font-sans-medium text-[13px] text-saldio-blue dark:text-saldio-dark-blue">{formatMonthLabel(value)}</Text>
        <Ionicons name="chevron-down" size={13} color={blue} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setOpen(false)}>
          <View className="max-h-[70%] rounded-t-2xl bg-white pb-6 pt-4 dark:bg-saldio-dark-card">
            <Text className="mb-1 px-5 font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">Pilih bulan</Text>
            <FlatList
              data={list}
              keyExtractor={(m) => m}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                  className="min-h-[50px] flex-row items-center justify-between px-5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
                >
                  <Text
                    className={`text-[15.5px] ${
                      item === value ? "font-sans-semibold text-saldio-blue dark:text-saldio-dark-blue" : "font-sans text-saldio-ink dark:text-saldio-dark-ink"
                    }`}
                  >
                    {formatMonthLabel(item)}
                  </Text>
                  {item === value ? <Ionicons name="checkmark" size={18} color={blue} /> : null}
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
