import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CategoryIcon } from "./CategoryIcon";
import { ActionMenu, type ActionMenuItem } from "./ActionMenu";
import { categoryLabel } from "../lib/categories";
import { formatSignedGrams, formatSignedRupiah } from "../lib/format";
import { useDarkColor } from "../lib/darkColors";
import type { Transaction } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import { hapticLongPress } from "../lib/haptics";

function SourceChip({ source }: { source: Transaction["source"] }) {
  if (source === "manual") {
    return (
      <View className="rounded-md bg-saldio-bg dark:bg-saldio-dark-bg px-1.5 py-0.5">
        <Text className="font-sans-medium text-[10px] text-saldio-soft dark:text-saldio-dark-soft">Manual</Text>
      </View>
    );
  }
  return (
    <View className="flex-row items-center rounded-md bg-saldio-sky dark:bg-saldio-dark-sky px-1.5 py-0.5">
      <Text className="font-sans-medium text-[10px] text-saldio-blue dark:text-saldio-dark-blue">PDF</Text>
    </View>
  );
}

/** Teks & warna nominal transaksi (Rupiah atau gram emas). */
export function txAmount(tx: Transaction): { text: string; color: string } {
  const green = "text-saldio-green dark:text-saldio-dark-green";
  const red = "text-saldio-red dark:text-saldio-dark-red";
  if (tx.type === "buy_gold" || tx.type === "sell_gold") {
    const buy = tx.type === "buy_gold";
    return { text: formatSignedGrams(buy ? tx.grams ?? 0 : -(tx.grams ?? 0)), color: buy ? green : red };
  }
  const income = tx.type === "income";
  return { text: formatSignedRupiah(income ? tx.amount ?? 0 : -(tx.amount ?? 0)), color: income ? green : red };
}

/**
 * Satu baris transaksi di dalam ListGroup. Ketuk = edit, tekan lama = menu
 * (Edit/Hapus + item tambahan). Dalam mode pilih, ketuk = centang.
 */
export function TxListRow({
  tx,
  walletTag,
  walletTagColor,
  onEdit,
  onDelete,
  extraMenuItems,
  selectMode = false,
  selected = false,
  onToggleSelect,
  hideAmount = false,
}: {
  tx: Transaction;
  walletTag?: string;
  walletTagColor?: string;
  onEdit: () => void;
  onDelete: () => void;
  extraMenuItems?: ActionMenuItem[];
  selectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  /** Sembunyikan nominal (mode privasi di Beranda) */
  hideAmount?: boolean;
}) {
  const { data } = useAppData();
  const [menuOpen, setMenuOpen] = useState(false);
  const muted = useDarkColor("muted");
  const isGold = tx.type === "buy_gold" || tx.type === "sell_gold";
  const category = isGold ? "Emas" : tx.category;
  const label = categoryLabel(category, data.customCategories);
  const amount = txAmount(tx);

  return (
    <Pressable
      onPress={selectMode ? onToggleSelect : onEdit}
      onLongPress={
        selectMode
          ? undefined
          : () => {
              hapticLongPress();
              setMenuOpen(true);
            }
      }
      delayLongPress={350}
      accessibilityHint={selectMode ? undefined : "Ketuk untuk edit, tekan lama untuk opsi lain"}
      accessibilityState={selectMode ? { checked: selected } : undefined}
      className="flex-row items-center gap-3 px-3 py-2.5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
    >
      {selectMode ? (
        <View
          className={`h-6 w-6 items-center justify-center rounded-md ${
            selected
              ? "bg-saldio-blue dark:bg-saldio-dark-blue"
              : "border-2 border-saldio-border dark:border-saldio-dark-border bg-white dark:bg-saldio-surface"
          }`}
        >
          {selected ? <Ionicons name="checkmark" size={14} color="white" /> : null}
        </View>
      ) : null}
      <CategoryIcon category={category} size={36} />
      <View className="flex-1">
        <Text className="font-sans-semibold text-sm text-saldio-ink dark:text-saldio-dark-ink" numberOfLines={1}>
          {tx.note || label}
        </Text>
        <View className="mt-1 flex-row items-center gap-1.5">
          {walletTag ? (
            <View className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: (walletTagColor ?? "#64748B") + "22" }}>
              <Text className="font-sans-bold text-[10px]" style={{ color: walletTagColor ?? "#64748B" }}>
                {walletTag}
              </Text>
            </View>
          ) : null}
          <Text className="font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">{label}</Text>
          <SourceChip source={tx.source} />
          {tx.receiptImage ? <Ionicons name="image" size={11} color={muted} /> : null}
        </View>
      </View>
      <Text className={`font-mono-semibold text-[12px] ${amount.color}`}>{hideAmount ? "••••" : amount.text}</Text>
      <ActionMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={[
          {
            label: "Edit",
            icon: "pencil",
            onPress: () => {
              setMenuOpen(false);
              onEdit();
            },
          },
          ...(extraMenuItems ?? []).map((item) => ({
            ...item,
            onPress: () => {
              setMenuOpen(false);
              item.onPress();
            },
          })),
          {
            label: "Hapus",
            icon: "trash",
            destructive: true,
            onPress: () => {
              setMenuOpen(false);
              onDelete();
            },
          },
        ]}
      />
    </Pressable>
  );
}
