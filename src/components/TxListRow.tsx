import React, { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CategoryIcon } from "./CategoryIcon";
import { ActionMenu, type ActionMenuItem } from "./ActionMenu";
import { categoryLabel } from "../lib/categories";
import { formatSignedGrams, formatSignedRupiah } from "../lib/format";
import { useDarkColor } from "../lib/darkColors";
import type { Transaction } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import { TABULAR } from "./Section";
import { hapticLongPress } from "../lib/haptics";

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
  /** Nama dompet, ditampilkan di baris kedua. */
  walletTag?: string;
  /** @deprecated Tidak dipakai lagi — baris tidak berwarna per dompet. */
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
  const checkColor = useDarkColor("card");
  const isGold = tx.type === "buy_gold" || tx.type === "sell_gold";
  const category = isGold ? "Emas" : tx.category;
  const label = categoryLabel(category, data.customCategories);
  const amount = txAmount(tx);
  // Hanya pemasukan/beli emas yang diberi warna; pengeluaran cukup warna teks biasa.
  const amountColor = tx.type === "income" || tx.type === "buy_gold" ? amount.color : "text-saldio-ink dark:text-saldio-dark-ink";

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
      onTouchEnd={(event) => {
        // Chrome bisa mengirim klik ke aksi yang baru muncul di bawah jari.
        // Sentuhan berikutnya pada portal menu harus tetap dapat memilih aksi.
        if (Platform.OS === "web" && menuOpen && event.currentTarget.contains(event.target)) {
          event.preventDefault();
        }
      }}
      accessibilityHint={selectMode ? undefined : "Ketuk untuk edit, tekan lama untuk opsi lain"}
      accessibilityState={selectMode ? { checked: selected } : undefined}
      className="min-h-[62px] flex-row items-center gap-3 px-5 py-2.5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
    >
      {selectMode ? (
        <View
          className={`h-[20px] w-[20px] items-center justify-center rounded-[5px] ${
            selected ? "bg-saldio-blue dark:bg-saldio-dark-blue" : "border-[1.5px] border-saldio-muted/50 dark:border-saldio-dark-muted/50"
          }`}
        >
          {selected ? <Ionicons name="checkmark" size={14} color={checkColor} /> : null}
        </View>
      ) : null}
      <CategoryIcon category={category} size={38} />
      <View className="flex-1">
        <Text className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink" numberOfLines={1}>
          {tx.note || label}
        </Text>
        <View className="mt-0.5 flex-row items-center gap-1">
          <Text className="shrink font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted" numberOfLines={1}>
            {[walletTag, label, tx.source === "manual" ? null : "PDF"].filter(Boolean).join(" · ")}
          </Text>
          {tx.receiptImage ? <Ionicons name="image-outline" size={12} color={muted} /> : null}
        </View>
      </View>
      <Text style={TABULAR} className={`font-sans-semibold text-[15px] ${amountColor}`}>
        {hideAmount ? "••••" : amount.text.replace("Rp", "").replace("-", "−")}
      </Text>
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
