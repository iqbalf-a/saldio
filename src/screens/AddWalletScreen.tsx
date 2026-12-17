import React, { useState } from "react";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { TEMPLATE_BADGES, WALLET_TEMPLATES } from "../lib/templates";
import type { WalletTemplateKey } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import type { HomeScreenProps } from "../navigation/types";
import { useTheme } from '../components/ThemeProvider';

type Selection = WalletTemplateKey | "gold";

const GRID_ORDER: WalletTemplateKey[] = ["bank_jago", "mandiri", "bca", "super_bank", "neo_bank", "custom"];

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

export function AddWalletScreen({ navigation }: HomeScreenProps<"AddWallet">) {
  const { addWallet } = useAppData();
  const { isDark } = useTheme();
  const [selected, setSelected] = useState<Selection>("bank_jago");
  const [name, setName] = useState("");
  const [balanceInput, setBalanceInput] = useState("");
  const [grams, setGrams] = useState("");
  const [includeInTotal, setIncludeInTotal] = useState(true);

  const isGold = selected === "gold";
  const template = isGold ? null : WALLET_TEMPLATES.find((t) => t.key === selected)!;
  const placeholderName = isGold ? "mis. Emas Pegadaian" : `mis. ${template!.label} Utama`;
  const canSubmit = name.trim().length > 0;

  const submit = () => {
    if (!canSubmit) return;
    const wallet = addWallet(
      isGold
        ? {
            name: name.trim(),
            template: "custom",
            type: "gold",
            totalGrams: parseFloat(grams.replace(",", ".")) || 0,
            supportsPdfImport: false,
            includeInTotal,
          }
        : {
            name: name.trim(),
            template: template!.key,
            type: template!.key === "custom" ? "cash" : "bank",
            initialBalance: parseRupiahInput(balanceInput),
            supportsPdfImport: template!.supportsPdfImport,
            includeInTotal,
          }
    );
    navigation.replace("WalletDetail", { walletId: wallet.id });
  };

  return (
    <Screen header={<ScreenHeader title="Tambah Dompet" />}>

      <Text className="mb-2.5 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">Pilih template</Text>
      {/* Grid ringkas 4 kolom supaya form di bawahnya langsung terlihat. */}
      <View className="flex-row flex-wrap gap-y-2.5" style={{ columnGap: "2%" }}>
        {[...GRID_ORDER, "gold" as const].map((key) => {
          const gold = key === "gold";
          const badge = gold ? null : TEMPLATE_BADGES[key];
          const label = gold ? "Emas" : key === "custom" ? "Kustom" : WALLET_TEMPLATES.find((x) => x.key === key)!.label;
          const active = selected === key;
          return (
            <Pressable
              key={key}
              onPress={() => setSelected(key)}
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              className={`w-[23.5%] items-center rounded-2xl border-2 px-1 py-2.5 active:opacity-80 ${
                gold ? "bg-saldio-gold-bg dark:bg-saldio-dark-gold-bg" : "bg-white dark:bg-saldio-surface"
              } ${active ? (gold ? "border-saldio-gold" : "border-saldio-blue") : "border-transparent"}`}
            >
              <View
                className="h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: gold ? "rgba(255,255,255,0.7)" : badge!.background }}
              >
                {gold ? (
                  <Ionicons name="server" size={17} color="#B08415" />
                ) : key === "custom" ? (
                  <Ionicons name="pencil" size={17} color={badge!.color} />
                ) : (
                  <Text className="font-sans-bold text-sm" style={{ color: badge!.color }}>
                    {badge!.initials}
                  </Text>
                )}
              </View>
              <Text
                numberOfLines={1}
                className={`mt-1.5 font-sans-semibold text-xs ${
                  gold ? "text-saldio-gold-ink dark:text-saldio-dark-gold-ink" : "text-saldio-ink dark:text-saldio-dark-ink"
                }`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Keterangan template terpilih */}
      <View className="mt-2.5 flex-row items-center gap-1.5 px-1">
        {isGold ? (
          <>
            <Ionicons name="information-circle" size={14} color="#B08415" />
            <Text className="flex-1 font-sans text-xs text-saldio-gold-ink dark:text-saldio-dark-gold-ink">
              Dicatat dalam gram, nilai mengikuti harga per gram.
            </Text>
          </>
        ) : selected === "custom" ? (
          <>
            <Ionicons name="information-circle" size={14} color="#7D828C" />
            <Text className="flex-1 font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">
              Nama bebas, transaksi dicatat manual.
            </Text>
          </>
        ) : template!.supportsPdfImport ? (
          <>
            <Ionicons name="document-text" size={13} color="#0E8A4E" />
            <Text className="flex-1 font-sans text-xs text-saldio-green dark:text-saldio-dark-green">
              Mendukung impor mutasi PDF dari aplikasi {template!.label}.
            </Text>
          </>
        ) : (
          <>
            <Ionicons name="information-circle" size={14} color="#7D828C" />
            <Text className="flex-1 font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">
              Transaksi dicatat manual.
            </Text>
          </>
        )}
      </View>

      {/* Detail dompet */}
      <Text className="mb-2.5 mt-5 font-sans-semibold text-sm text-saldio-soft dark:text-saldio-dark-soft">Detail dompet</Text>
      <View className="rounded-2xl border-2 border-saldio-blue bg-white dark:bg-saldio-surface px-4 py-3">
        <Text className="font-sans text-xs text-saldio-blue">Nama dompet</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={placeholderName}
          placeholderTextColor={isDark ? '#9CA3AF' : '#7D828C'}
          className="mt-1 font-sans-semibold text-base text-saldio-ink dark:text-saldio-dark-ink"
        />
      </View>

      <View className="mt-3 rounded-2xl bg-white dark:bg-saldio-surface px-4 py-3">
        <Text className="font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">
          {isGold ? "Gram awal (opsional)" : "Saldo awal"}
        </Text>
        {isGold ? (
          <TextInput
            value={grams}
            onChangeText={(v) => setGrams(v.replace(/[^0-9.,]/g, ""))}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={isDark ? '#9CA3AF' : '#7D828C'}
            className="mt-1 font-mono-semibold text-base text-saldio-ink dark:text-saldio-dark-ink"
          />
        ) : (
          <View className="flex-row items-center">
            <Text className="font-mono-semibold text-base text-saldio-ink dark:text-saldio-dark-ink">Rp</Text>
            <TextInput
              value={balanceInput}
              onChangeText={(v) => setBalanceInput(formatRupiahInput(v))}
              placeholder="0"
              keyboardType="decimal-pad"
              placeholderTextColor={isDark ? '#9CA3AF' : '#7D828C'}
              className="mt-0 flex-1 font-mono-semibold text-base text-saldio-ink dark:text-saldio-dark-ink"
            />
          </View>
        )}
      </View>

      <View className="mt-3 flex-row items-center justify-between rounded-2xl bg-white dark:bg-saldio-surface px-4 py-3">
        <View className="flex-1 pr-3">
          <Text className="font-sans-semibold text-sm text-saldio-ink dark:text-saldio-dark-ink">
            Hitung ke Total Aset
          </Text>
          <Text className="mt-0.5 font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">
            Matikan untuk dompet yang sumbernya sudah dihitung di dompet lain (mis. dompet
            pengeluaran harian), supaya tidak dobel di Total Aset.
          </Text>
        </View>
        <Switch value={includeInTotal} onValueChange={setIncludeInTotal} />
      </View>

      <View className="mt-6">
        <PrimaryButton
          label="Buat Dompet"
          onPress={submit}
          disabled={!canSubmit}
          variant={isGold ? "gold" : "primary"}
        />
      </View>
    </Screen>
  );
}
