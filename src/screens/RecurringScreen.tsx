import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen, ScreenHeader } from "../components/Screen";
import { ListGroup } from "../components/ListGroup";
import { PrimaryButton } from "../components/PrimaryButton";
import { useAppData } from "../state/AppDataContext";
import { useConfirm } from "../components/ConfirmModal";
import { categoriesFor } from "../lib/categories";
import { formatRupiah, formatShortDate, toISODate } from "../lib/format";
import type { RecurringFrequency, RecurringTransaction, Wallet } from "../lib/types";
import { useDarkColor } from "../lib/darkColors";
import { useTheme } from "../components/ThemeProvider";
import type { HomeScreenProps } from "../navigation/types";
import { CategoryIcon } from "../components/CategoryIcon";
import { WalletBadge } from "../components/WalletBadge";
import { DatePickerField } from "../components/DatePickerField";
import { ChoiceChip, FieldLabel, FormSwitch, INPUT_BOX } from "../components/Form";
import { TABULAR } from "../components/Section";

const FREQ_OPTIONS: { key: RecurringFrequency; label: string }[] = [
  { key: "weekly", label: "Mingguan" },
  { key: "monthly", label: "Bulanan" },
  { key: "yearly", label: "Tahunan" },
];

function withDots(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function RecurringScreen({ navigation }: HomeScreenProps<"Recurring">) {
  const { data, addRecurring, updateRecurring, removeRecurring } = useAppData();
  const confirm = useConfirm();
  const customCats = data.customCategories ?? [];
  // Nominal berulang dalam Rupiah, jadi dompet emas tidak ditawarkan.
  const cashWallets = (data.wallets ?? []).filter((w: Wallet) => w.type !== "gold");
  const recurring = data.recurringTransactions ?? [];
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const blue = useDarkColor("blue");
  const muted = useDarkColor("muted");
  const { isDark } = useTheme();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [walletId, setWalletId] = useState(cashWallets[0]?.id ?? "");
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [dueDate, setDueDate] = useState(toISODate(new Date()));

  const startAdd = () => {
    setEditing(null);
    setAdding(true);
    setTitle("");
    setAmount("");
    setCategory(undefined);
    setWalletId(cashWallets[0]?.id ?? "");
    setFrequency("monthly");
    setDueDate(toISODate(new Date()));
  };

  const startEdit = (r: RecurringTransaction) => {
    setAdding(false);
    setEditing(r.id);
    setTitle(r.title);
    setAmount(String(r.amount));
    setCategory(r.category);
    setWalletId(r.walletId);
    setFrequency(r.frequency);
    setDueDate(r.nextDue);
  };

  const cancel = () => {
    setAdding(false);
    setEditing(null);
  };

  const save = () => {
    const trimmed = title.trim();
    const amt = parseInt(amount.replace(/\D/g, ""), 10);
    if (!trimmed || amt <= 0 || !walletId) return;
    const base = { title: trimmed, amount: amt, category, walletId, frequency, nextDue: dueDate };
    if (adding) {
      addRecurring({ ...base, active: true });
    } else if (editing) {
      updateRecurring(editing, base);
    }
    cancel();
  };

  const handleDelete = (r: RecurringTransaction) => {
    confirm({
      title: `Hapus "${r.title}"?`,
      message: "Transaksi berulang ini akan dihapus permanen.",
      confirmLabel: "Hapus",
      onConfirm: () => {
        removeRecurring(r.id);
        if (editing === r.id) cancel();
      },
    });
  };

  const handleToggle = (r: RecurringTransaction) => {
    updateRecurring(r.id, { active: !r.active });
  };

  const isFormOpen = adding || editing !== null;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dueDate);
  const canSubmit = !!title.trim() && parseInt(amount.replace(/\D/g, ""), 10) > 0 && !!walletId && validDate;

  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";
  const freqLabel = (f: RecurringFrequency) => FREQ_OPTIONS.find((o) => o.key === f)?.label ?? "";
  // Transaksi berulang dicatat sebagai pengeluaran.
  const pickableCats = categoriesFor("expense", customCats);
  const activeCount = recurring.filter((r) => r.active).length;

  return (
    <Screen
      surface
      header={
        <ScreenHeader
          title="Transaksi Berulang"
          right={
            !isFormOpen ? (
              <Pressable onPress={startAdd} hitSlop={8} accessibilityLabel="Tambah transaksi berulang" className="flex-row items-center gap-1 active:opacity-70">
                <Ionicons name="add" size={18} color={blue} />
                <Text className="font-sans-semibold text-[14px] text-saldio-blue dark:text-saldio-dark-blue">Tambah</Text>
              </Pressable>
            ) : undefined
          }
        />
      }
    >
      <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">
        {activeCount} aktif{recurring.length > activeCount ? ` · ${recurring.length - activeCount} dijeda` : ""}
      </Text>

      {recurring.length === 0 && !isFormOpen && (
        <View className="items-center px-6 py-12">
          <Ionicons name="repeat-outline" size={36} color={muted} />
          <Text className="mt-3 font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">Belum ada transaksi berulang</Text>
          <Text className="mt-1 text-center font-sans text-[13.5px] leading-5 text-saldio-muted dark:text-saldio-dark-muted">
            Tambahkan langganan atau tagihan rutin seperti Netflix, listrik, atau asuransi.
          </Text>
          <Pressable
            onPress={startAdd}
            className="mt-5 h-11 flex-row items-center gap-1.5 rounded-[10px] border border-saldio-border px-4 active:opacity-70 dark:border-saldio-dark-border"
          >
            <Ionicons name="add" size={18} color={blue} />
            <Text className="font-sans-semibold text-[14px] text-saldio-blue dark:text-saldio-dark-blue">Tambah transaksi berulang</Text>
          </Pressable>
        </View>
      )}

      {/* Form tambah / edit */}
      {isFormOpen && (
        <View className="mt-4 rounded-xl border border-saldio-border p-4 dark:border-saldio-dark-border">
          <Text className="mb-4 font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
            {adding ? "Transaksi berulang baru" : "Edit transaksi berulang"}
          </Text>

          <FieldLabel>Judul</FieldLabel>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="mis. Netflix, Listrik, Asuransi…"
            placeholderTextColor={placeholderColor}
            className={`${INPUT_BOX} h-12 px-3.5 font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink`}
            autoFocus
          />

          <FieldLabel className="mt-4">Jumlah</FieldLabel>
          <View className={`${INPUT_BOX} h-12 flex-row items-center gap-1.5 px-3.5`}>
            <Text className="font-sans-medium text-[15px] text-saldio-muted dark:text-saldio-dark-muted">Rp</Text>
            <TextInput
              value={amount ? withDots(amount.replace(/\D/g, "")) : ""}
              onChangeText={(v) => setAmount(v.replace(/\D/g, ""))}
              placeholder="0"
              placeholderTextColor={placeholderColor}
              keyboardType="numeric"
              style={{ ...TABULAR, minWidth: 0 }}
              className="flex-1 font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink"
            />
          </View>

          <FieldLabel className="mt-4">Frekuensi</FieldLabel>
          <View className="flex-row flex-wrap gap-2">
            {FREQ_OPTIONS.map((f) => (
              <ChoiceChip key={f.key} label={f.label} active={frequency === f.key} onPress={() => setFrequency(f.key)} />
            ))}
          </View>

          <FieldLabel className="mt-4">Jatuh tempo berikutnya</FieldLabel>
          <DatePickerField value={dueDate} onChange={setDueDate} />

          <FieldLabel className="mt-4">Dompet</FieldLabel>
          <View className="flex-row flex-wrap gap-2">
            {/* Dompet lama yang sudah terpilih tetap tampil walau jenisnya emas. */}
            {(data.wallets ?? []).filter((w: Wallet) => w.type !== "gold" || w.id === walletId).map((w: Wallet) => (
              <ChoiceChip
                key={w.id}
                label={w.name}
                active={walletId === w.id}
                onPress={() => setWalletId(w.id)}
                leading={<WalletBadge name={w.name} template={w.template} type={w.type} size={22} />}
              />
            ))}
          </View>

          <FieldLabel className="mt-4">Kategori</FieldLabel>
          <View className="flex-row flex-wrap gap-2">
            {pickableCats.map((c) => (
              <ChoiceChip
                key={c.key}
                label={c.label}
                active={category === c.key}
                onPress={() => setCategory(c.key)}
                leading={<CategoryIcon category={c.key} size={22} tinted />}
              />
            ))}
          </View>

          <View className="mt-5 flex-row gap-3">
            <Pressable
              onPress={cancel}
              className="h-12 flex-1 items-center justify-center rounded-[10px] border border-saldio-border active:opacity-80 dark:border-saldio-dark-border"
            >
              <Text className="font-sans-semibold text-[15px] text-saldio-soft dark:text-saldio-dark-soft">Batal</Text>
            </Pressable>
            <View className="flex-1">
              <PrimaryButton label="Simpan" onPress={save} disabled={!canSubmit} />
            </View>
          </View>
        </View>
      )}

      {/* Daftar transaksi berulang */}
      {recurring.length > 0 && (
        <ListGroup flush inset={70} className="mt-3">
          {recurring.map((r) => {
            const wallet = data.wallets?.find((w: Wallet) => w.id === r.walletId);
            return (
              <View key={r.id} className="flex-row items-center gap-3.5 px-5 py-3">
                <View style={!r.active ? { opacity: 0.45 } : undefined}>
                  <CategoryIcon category={r.category} size={36} />
                </View>
                <Pressable onPress={() => startEdit(r)} className="flex-1 active:opacity-70" accessibilityLabel={`Edit ${r.title}`}>
                  <View className="flex-row items-baseline justify-between gap-2">
                    <Text
                      numberOfLines={1}
                      className={`flex-1 font-sans-medium text-[15px] ${r.active ? "text-saldio-ink dark:text-saldio-dark-ink" : "text-saldio-muted dark:text-saldio-dark-muted"}`}
                    >
                      {r.title}
                    </Text>
                    <Text
                      style={TABULAR}
                      className={`font-sans-medium text-[15px] ${r.active ? "text-saldio-ink dark:text-saldio-dark-ink" : "text-saldio-muted dark:text-saldio-dark-muted"}`}
                    >
                      {formatRupiah(r.amount).replace(/^Rp\s?/, "")}
                    </Text>
                  </View>
                  <Text numberOfLines={1} className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                    {r.active ? `${freqLabel(r.frequency)} · ${formatShortDate(r.nextDue)}` : "Dijeda"} · {wallet?.name ?? "?"}
                  </Text>
                </Pressable>
                <FormSwitch value={r.active} onValueChange={() => handleToggle(r)} />
                <Pressable
                  hitSlop={8}
                  onPress={() => handleDelete(r)}
                  accessibilityLabel={`Hapus ${r.title}`}
                  className="h-8 w-6 items-center justify-center active:opacity-60"
                >
                  <Ionicons name="trash-outline" size={17} color={muted} />
                </Pressable>
              </View>
            );
          })}
        </ListGroup>
      )}
    </Screen>
  );
}
