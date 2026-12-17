import React, { useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ChoiceChip, INPUT_BOX } from "./Form";
import { useDarkColor } from "../lib/darkColors";

interface Props {
  /** Jangka waktu terpilih, dalam bulan. */
  value: number;
  onChange: (months: number) => void;
}

const PRESETS = [3, 6, 12, 24];
const MIN_MONTHS = 2;
const MAX_MONTHS = 60;

/** Dropdown filter jangka waktu tren ("6 bulan ⌄") — preset cepat + custom bulan. */
export function TrendPeriodPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [customInput, setCustomInput] = useState(String(value));
  const soft = useDarkColor("soft");
  const muted = useDarkColor("muted");

  const openPicker = () => {
    setCustomInput(String(value));
    setOpen(true);
  };

  const applyCustom = () => {
    const n = parseInt(customInput.replace(/\D/g, ""), 10);
    if (!n) return;
    const clamped = Math.min(Math.max(n, MIN_MONTHS), MAX_MONTHS);
    onChange(clamped);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        onPress={openPicker}
        className="flex-row items-center gap-1 rounded-full border border-saldio-border px-3 py-1.5 active:opacity-70 dark:border-saldio-dark-border"
      >
        <Text className="font-sans-medium text-[13px] text-saldio-ink dark:text-saldio-dark-ink">{value} bulan</Text>
        <Ionicons name="chevron-down" size={14} color={soft} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setOpen(false)}>
          <Pressable className="rounded-t-2xl bg-white px-5 pb-8 pt-5 dark:bg-saldio-dark-card" onPress={() => {}}>
            <Text className="mb-3 font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">
              Jangka waktu tren
            </Text>

            <View className="flex-row flex-wrap gap-2">
              {PRESETS.map((m) => (
                <ChoiceChip
                  key={m}
                  label={`${m} bulan`}
                  active={m === value}
                  onPress={() => {
                    onChange(m);
                    setOpen(false);
                  }}
                />
              ))}
            </View>

            <View className="my-4 h-px bg-saldio-border dark:bg-saldio-dark-border" />

            <Text className="mb-2 font-sans-medium text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
              Atau tentukan sendiri (2–60 bulan)
            </Text>
            <View className="flex-row items-center gap-2">
              <View className={`${INPUT_BOX} h-12 flex-1 justify-center px-3.5`}>
                <TextInput
                  value={customInput}
                  onChangeText={(v) => setCustomInput(v.replace(/\D/g, ""))}
                  placeholder="mis. 18"
                  placeholderTextColor={muted}
                  keyboardType="number-pad"
                  className="font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink"
                />
              </View>
              <Pressable
                onPress={applyCustom}
                className="h-12 items-center justify-center rounded-[10px] bg-saldio-blue px-5 active:opacity-80 dark:bg-saldio-dark-blue"
              >
                <Text className="font-sans-semibold text-[15px] text-white dark:text-saldio-dark-bg">Terapkan</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
