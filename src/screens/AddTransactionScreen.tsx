import React, { useMemo, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { DatePickerField } from "../components/DatePickerField";
import { ReceiptPicker } from "../components/ReceiptPicker";
import { WalletBadge } from "../components/WalletBadge";
import { useToast } from "../components/Toast";
import { hapticSuccess } from "../lib/haptics";
import { allCategories } from "../lib/categories";
import { CategoryIcon } from "../components/CategoryIcon";
import { ChoiceChip, FieldLabel, INPUT_BOX, UnderlineTabs } from "../components/Form";
import { TABULAR } from "../components/Section";
import { toISODate } from "../lib/format";
import type { TransactionType } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import type { HomeScreenProps } from "../navigation/types";
import { useTheme } from "../components/ThemeProvider";

/** Format Rupiah input as user types: "1500000" → "1.500.000", "1500000,50" → "1.500.000,50" */
function formatRupiahInput(s: string): string {
  const cleaned = s.replace(/[^\d,]/g, "");
  const parts = cleaned.split(",");
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return parts.length > 1 ? `${integerPart},${parts[1]}` : integerPart;
}

/** Parse formatted Rupiah input for storage: "1.500.000,50" → 1500000.50 */
function parseRupiahInput(s: string): number {
  const cleaned = s.replace(/\./g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export function AddTransactionScreen({ route, navigation }: HomeScreenProps<"AddTransaction">) {
  const { data, addTransaction, updateTransaction } = useAppData();
  const { isDark } = useTheme();
  const toast = useToast();
  const isEdit = !!route.params?.transactionId;
  const existingTx = isEdit ? data.transactions.find((t) => t.id === route.params.transactionId) : null;
  const wallets = data.wallets;
  // Dibuka tanpa dompet tertentu (mis. dari tombol + di Beranda): pakai dompet
  // non-emas dari transaksi manual terakhir, supaya pencatatan rutin cukup isi nominal.
  const lastUsedWalletId = useMemo(() => {
    for (let i = data.transactions.length - 1; i >= 0; i--) {
      const t = data.transactions[i];
      if (t.source === "manual" && wallets.some((w) => w.id === t.walletId && w.type !== "gold")) return t.walletId;
    }
    return wallets.find((w) => w.type !== "gold")?.id ?? wallets[0]?.id;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [walletId, setWalletId] = useState(route.params?.walletId ?? existingTx?.walletId ?? lastUsedWalletId);
  const wallet = wallets.find((w) => w.id === walletId);
  // Dompet terpilih di awal ditaruh paling depan agar chip-nya selalu terlihat.
  const pickerWallets = useMemo(
    () => [...wallets].sort((a, b) => (a.id === walletId ? -1 : b.id === walletId ? 1 : 0)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wallets]
  );
  const isGold = wallet?.type === "gold";

  const [txType, setTxType] = useState<string>(existingTx?.type ?? (isGold ? "buy_gold" : "expense"));
  const [amountInput, setAmountInput] = useState(existingTx?.amount ? formatRupiahInput(String(existingTx.amount)) : "");
  const [grams, setGrams] = useState(existingTx?.grams ? String(existingTx.grams) : "");
  const [category, setCategory] = useState(existingTx?.category ?? "Makanan");
  const [note, setNote] = useState(existingTx?.note ?? "");
  const [date, setDate] = useState(existingTx?.date ?? toISODate(new Date()));
  const [receiptImage, setReceiptImage] = useState<string | undefined>(existingTx?.receiptImage);

  const categories = useMemo(() => allCategories(data.customCategories).filter((c) => c.key !== "Emas" && c.key !== "Transfer"), [data.customCategories]);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const canSubmit =
    !!wallet && validDate && (isGold ? parseFloat(grams.replace(",", ".")) > 0 : parseRupiahInput(amountInput) > 0);

  const submit = () => {
    if (!canSubmit || !wallet) return;
    const txData = isGold
      ? {
          walletId: wallet.id,
          date,
          type: (txType === "sell_gold" ? "sell_gold" : "buy_gold") as TransactionType,
          grams: parseFloat(grams.replace(",", ".")),
          note: note.trim() || undefined,
          source: "manual" as const,
        }
      : {
          walletId: wallet.id,
          date,
          type: (txType === "income" ? "income" : "expense") as TransactionType,
          amount: parseRupiahInput(amountInput),
          category,
          note: note.trim() || undefined,
          source: "manual" as const,
          receiptImage,
        };
    if (isEdit && existingTx) {
      updateTransaction(existingTx.id, txData);
      toast({ message: "Perubahan tersimpan", icon: "checkmark-circle" });
    } else {
      addTransaction(txData);
      toast({ message: `Tersimpan di ${wallet.name}`, icon: "checkmark-circle" });
    }
    hapticSuccess();
    navigation.goBack();
  };

  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";
  const typeOptions = isGold
    ? [
        { key: "buy_gold", label: "Beli Emas" },
        { key: "sell_gold", label: "Jual Emas" },
      ]
    : [
        { key: "expense", label: "Pengeluaran" },
        { key: "income", label: "Pemasukan" },
      ];

  return (
    <Screen
      surface
      header={<ScreenHeader title={isEdit ? "Edit Transaksi" : isGold ? "Catat Transaksi Emas" : "Tambah Transaksi"} />}
      footer={<PrimaryButton label="Simpan Transaksi" onPress={submit} disabled={!canSubmit} />}
    >
      <UnderlineTabs options={typeOptions} value={txType} onChange={setTxType} />

      {/* Nominal — isian utama, dibuat paling besar */}
      <View className="mt-5 border-b border-saldio-border pb-2 dark:border-saldio-dark-border">
        <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">
          {isGold ? "Berat (gram)" : "Nominal"}
        </Text>
        {isGold ? (
          <View className="mt-1 flex-row items-baseline gap-1.5">
            <TextInput
              value={grams}
              onChangeText={(v) => setGrams(v.replace(/[^0-9.,]/g, ""))}
              placeholder="0,5"
              keyboardType="decimal-pad"
              autoFocus={!isEdit}
              accessibilityLabel="Berat emas dalam gram"
              placeholderTextColor={placeholderColor}
              style={{ ...TABULAR, minWidth: 0 }}
              className="flex-1 font-sans-semibold text-[32px] text-saldio-ink dark:text-saldio-dark-ink"
            />
            <Text className="font-sans-medium text-[18px] text-saldio-muted dark:text-saldio-dark-muted">gram</Text>
          </View>
        ) : (
          <View className="mt-1 flex-row items-center gap-1.5">
            <Text className="font-sans-semibold text-[22px] text-saldio-muted dark:text-saldio-dark-muted">Rp</Text>
            <TextInput
              value={amountInput}
              onChangeText={(v) => setAmountInput(formatRupiahInput(v))}
              placeholder="0"
              keyboardType="decimal-pad"
              autoFocus={!isEdit}
              accessibilityLabel="Nominal"
              placeholderTextColor={placeholderColor}
              style={{ ...TABULAR, minWidth: 0 }}
              className="flex-1 font-sans-semibold text-[32px] text-saldio-ink dark:text-saldio-dark-ink"
            />
          </View>
        )}
      </View>

      {/* Pilih dompet (jika tidak dibuka dari dompet tertentu) */}
      {!route.params?.walletId ? (
        <View className="mt-5">
          <FieldLabel>Dompet</FieldLabel>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-5"
            contentContainerStyle={{ gap: 8, paddingHorizontal: 17 }}
          >
            {pickerWallets.map((w) => (
              <ChoiceChip
                key={w.id}
                label={w.name}
                active={w.id === walletId}
                onPress={() => {
                  setWalletId(w.id);
                  setTxType(w.type === "gold" ? "buy_gold" : "expense");
                }}
                leading={<WalletBadge name={w.name} template={w.template} type={w.type} size={24} />}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {!isGold ? (
        <View className="mt-5">
          <FieldLabel>Kategori</FieldLabel>
          <View className="flex-row flex-wrap gap-2">
            {categories.map((c) => (
              <ChoiceChip
                key={c.key}
                label={c.label}
                active={category === c.key}
                onPress={() => setCategory(c.key)}
                leading={<CategoryIcon category={c.key} size={24} tinted />}
              />
            ))}
          </View>
        </View>
      ) : null}

      <View className="mt-5">
        <FieldLabel>Catatan</FieldLabel>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={isGold ? "mis. Beli emas Pegadaian" : "mis. Makan siang warteg"}
          placeholderTextColor={placeholderColor}
          className={`${INPUT_BOX} h-12 px-3.5 font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink`}
        />
      </View>

      <View className="mt-5">
        <FieldLabel>Tanggal</FieldLabel>
        <DatePickerField value={date} onChange={setDate} />
      </View>

      {!isGold ? (
        <View className="mt-5">
          <FieldLabel>Foto struk (opsional)</FieldLabel>
          <ReceiptPicker value={receiptImage} onChange={setReceiptImage} />
        </View>
      ) : null}
    </Screen>
  );
}
