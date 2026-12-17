import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { TEMPLATE_BADGES, WALLET_TEMPLATES } from "../lib/templates";
import type { WalletTemplateKey } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import type { HomeScreenProps } from "../navigation/types";
import { useTheme } from '../components/ThemeProvider';
import { FieldLabel, FormSwitch, INPUT_BOX, Note } from "../components/Form";
import { TABULAR } from "../components/Section";
import { useDarkColor } from "../lib/darkColors";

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
  const soft = useDarkColor("soft");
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

  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";
  const info = isGold
    ? { icon: "information-circle-outline", text: "Dicatat dalam gram, nilai mengikuti harga per gram." }
    : selected === "custom"
      ? { icon: "information-circle-outline", text: "Nama bebas, transaksi dicatat manual." }
      : template!.supportsPdfImport
        ? { icon: "document-text-outline", text: `Mendukung impor mutasi PDF dari aplikasi ${template!.label}.` }
        : { icon: "information-circle-outline", text: "Transaksi dicatat manual." };

  return (
    <Screen
      surface
      header={<ScreenHeader title="Tambah Dompet" />}
      footer={<PrimaryButton label="Buat Dompet" onPress={submit} disabled={!canSubmit} />}
    >
      <FieldLabel>Pilih jenis</FieldLabel>
      {/* Grid ringkas 4 kolom supaya form di bawahnya langsung terlihat. */}
      <View className="flex-row flex-wrap gap-y-2" style={{ columnGap: "2%" }}>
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
              className={`w-[23.5%] items-center rounded-[10px] border px-1 py-2.5 active:opacity-80 ${
                active
                  ? "border-saldio-blue bg-saldio-sky dark:border-saldio-dark-blue dark:bg-saldio-dark-sky"
                  : "border-saldio-border dark:border-saldio-dark-border"
              }`}
            >
              <View className="h-9 w-9 items-center justify-center rounded-full bg-saldio-bg dark:bg-saldio-dark-bg">
                {gold ? (
                  <Ionicons name="server-outline" size={17} color={soft} />
                ) : key === "custom" ? (
                  <Ionicons name="create-outline" size={17} color={soft} />
                ) : (
                  <Text className="font-sans-semibold text-[13px]" style={{ color: soft }}>
                    {badge!.initials}
                  </Text>
                )}
              </View>
              <Text
                numberOfLines={1}
                className={`mt-1.5 font-sans-medium text-[12.5px] ${
                  active ? "text-saldio-blue dark:text-saldio-dark-blue" : "text-saldio-ink dark:text-saldio-dark-ink"
                }`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Note icon={info.icon} className="mt-2.5">
        {info.text}
      </Note>

      <View className="mt-6">
        <FieldLabel>Nama dompet</FieldLabel>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={placeholderName}
          placeholderTextColor={placeholderColor}
          className={`${INPUT_BOX} h-12 px-3.5 font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink`}
        />
      </View>

      <View className="mt-5">
        <FieldLabel>{isGold ? "Gram awal (opsional)" : "Saldo awal"}</FieldLabel>
        <View className={`${INPUT_BOX} h-12 flex-row items-center gap-1.5 px-3.5`}>
          {!isGold ? <Text className="font-sans-medium text-[15px] text-saldio-muted dark:text-saldio-dark-muted">Rp</Text> : null}
          <TextInput
            value={isGold ? grams : balanceInput}
            onChangeText={(v) => (isGold ? setGrams(v.replace(/[^0-9.,]/g, "")) : setBalanceInput(formatRupiahInput(v)))}
            placeholder="0"
            keyboardType="decimal-pad"
            placeholderTextColor={placeholderColor}
            style={{ ...TABULAR, minWidth: 0 }}
            className="flex-1 font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink"
          />
          {isGold ? <Text className="font-sans text-[15px] text-saldio-muted dark:text-saldio-dark-muted">gram</Text> : null}
        </View>
      </View>

      <View className="mt-5 flex-row items-center justify-between border-t border-saldio-border pt-4 dark:border-saldio-dark-border">
        <View className="flex-1 pr-3">
          <Text className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">Hitung ke Total Aset</Text>
          <Text className="mt-0.5 font-sans text-[13px] leading-[18px] text-saldio-muted dark:text-saldio-dark-muted">
            Matikan untuk dompet yang sumbernya sudah dihitung di dompet lain (mis. dompet pengeluaran harian), supaya
            tidak dobel di Total Aset.
          </Text>
        </View>
        <FormSwitch value={includeInTotal} onValueChange={setIncludeInTotal} />
      </View>
    </Screen>
  );
}
