import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { DatePickerField } from "../components/DatePickerField";
import { ReceiptPicker } from "../components/ReceiptPicker";
import { WalletBadge } from "../components/WalletBadge";
import { useToast } from "../components/Toast";
import { hapticSuccess } from "../lib/haptics";
import { CATEGORIES, allCategories } from "../lib/categories";
import { toISODate } from "../lib/format";
import type { TransactionType } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import type { HomeScreenProps } from "../navigation/types";
import { useTheme } from '../components/ThemeProvider';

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

function TypeToggle({
  options,
  value,
  onChange,
  activeColor = "bg-saldio-blue",
}: {
  options: Array<{ key: string; label: string }>;
  value: string;
  onChange: (key: string) => void;
  activeColor?: string;
}) {
  return (
    <View className="flex-row rounded-full bg-white dark:bg-saldio-surface p-1">
      {options.map((o) => (
        <Pressable
          key={o.key}
          onPress={() => onChange(o.key)}
          className={`flex-1 items-center rounded-full py-2.5 ${value === o.key ? activeColor : ""}`}
        >
          <Text
            className={`font-sans-semibold text-sm ${
              value === o.key ? "text-white" : "text-saldio-soft dark:text-saldio-dark-soft"
            }`}
          >
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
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

  return (
    <Screen header={<ScreenHeader title={isEdit ? "Edit Transaksi" : isGold ? "Catat Transaksi Emas" : "Tambah Transaksi"} />}>

      {/* Pilih dompet (jika tidak dibuka dari dompet tertentu) */}
      {!route.params?.walletId ? (
        <View className="mb-4">
          <Text className="mb-2 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">Dompet</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {pickerWallets.map((w) => {
              const active = w.id === walletId;
              return (
                <Pressable
                  key={w.id}
                  onPress={() => {
                    setWalletId(w.id);
                    setTxType(w.type === "gold" ? "buy_gold" : "expense");
                  }}
                  accessibilityState={{ selected: active }}
                  className={`flex-row items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 ${
                    active ? "bg-saldio-blue" : "bg-white dark:bg-saldio-dark-card"
                  }`}
                >
                  <WalletBadge name={w.name} template={w.template} type={w.type} size={26} />
                  <Text
                    className={`font-sans-semibold text-sm ${
                      active ? "text-white" : "text-saldio-ink dark:text-saldio-dark-ink"
                    }`}
                  >
                    {w.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <Text className="mb-2 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">Jenis</Text>
      {isGold ? (
        <TypeToggle
          options={[
            { key: "buy_gold", label: "Beli Emas" },
            { key: "sell_gold", label: "Jual Emas" },
          ]}
          value={txType}
          onChange={setTxType}
          activeColor="bg-saldio-gold"
        />
      ) : (
        <TypeToggle
          options={[
            { key: "expense", label: "Pengeluaran" },
            { key: "income", label: "Pemasukan" },
          ]}
          value={txType}
          onChange={setTxType}
        />
      )}

      <Text className="mb-2 mt-5 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">
        {isGold ? "Berat (gram)" : "Nominal"}
      </Text>
      <View className="rounded-2xl bg-white dark:bg-saldio-surface px-4 py-3.5">
        {isGold ? (
          <TextInput
            value={grams}
            onChangeText={(v) => setGrams(v.replace(/[^0-9.,]/g, ""))}
            placeholder="0,5"
            keyboardType="decimal-pad"
            placeholderTextColor={isDark ? '#9CA3AF' : '#8A94A6'}
            className="font-mono-semibold text-2xl text-saldio-ink dark:text-saldio-dark-ink"
          />
        ) : (
          <View className="flex-row items-center gap-1">
            <Text className="font-mono-semibold text-2xl text-saldio-ink dark:text-saldio-dark-ink">Rp</Text>
            <TextInput
              value={amountInput}
              onChangeText={(v) => setAmountInput(formatRupiahInput(v))}
              placeholder="0"
              keyboardType="decimal-pad"
              placeholderTextColor={isDark ? '#9CA3AF' : '#8A94A6'}
              className="flex-1 font-mono-semibold text-2xl text-saldio-ink dark:text-saldio-dark-ink"
            />
          </View>
        )}
      </View>

      {!isGold ? (
        <>
          <Text className="mb-2 mt-5 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">Kategori</Text>
          <View className="flex-row flex-wrap gap-2">
            {categories.map((c) => (
              <Pressable
                key={c.key}
                onPress={() => setCategory(c.key)}
                className={`rounded-full px-4 py-2 ${
                  category === c.key ? "bg-saldio-blue" : "bg-white dark:bg-saldio-surface"
                }`}
              >
                <Text
                  className={`font-sans-semibold text-xs ${
                    category === c.key ? "text-white" : "text-saldio-soft dark:text-saldio-dark-soft"
                  }`}
                >
                  {c.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Text className="mb-2 mt-5 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">Catatan</Text>
      <View className="rounded-2xl bg-white dark:bg-saldio-surface px-4 py-3">
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={isGold ? "mis. Beli emas Pegadaian" : "mis. Makan siang warteg"}
          placeholderTextColor={isDark ? '#9CA3AF' : '#8A94A6'}
          className="font-sans text-base text-saldio-ink dark:text-saldio-dark-ink"
        />
      </View>

      {!isGold ? (
        <>
          <Text className="mb-2 mt-5 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">
            Foto Struk (opsional)
          </Text>
          <ReceiptPicker value={receiptImage} onChange={setReceiptImage} />
        </>
      ) : null}

      <Text className="mb-2 mt-5 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">Tanggal</Text>
      <DatePickerField value={date} onChange={setDate} accent={isGold ? "gold" : "blue"} />

      <View className="mt-8">
        <PrimaryButton
          label="Simpan Transaksi"
          onPress={submit}
          disabled={!canSubmit}
          variant={isGold ? "gold" : "primary"}
        />
      </View>
    </Screen>
  );
}
