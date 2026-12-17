import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { WalletBadge } from "../components/WalletBadge";
import { FieldLabel, FormSwitch, INPUT_BOX } from "../components/Form";
import { TABULAR } from "../components/Section";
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

export function EditWalletScreen({ route, navigation }: HomeScreenProps<"EditWallet">) {
  const { data, updateWallet } = useAppData();
  const wallet = data.wallets.find((w) => w.id === route.params.walletId);
  const [name, setName] = useState(wallet?.name ?? "");
  const isGold = wallet?.type === "gold";
  const { isDark } = useTheme();

  const [balanceInput, setBalanceInput] = useState(
    wallet?.initialBalance ? formatRupiahInput(String(wallet.initialBalance)) : ""
  );
  const [grams, setGrams] = useState(
    wallet?.totalGrams ? String(wallet.totalGrams) : ""
  );
  const [includeInTotal, setIncludeInTotal] = useState(wallet?.includeInTotal !== false);

  const canSubmit = name.trim().length > 0;

  if (!wallet) {
    navigation.goBack();
    return null;
  }

  const submit = () => {
    if (!canSubmit) return;
    updateWallet(wallet.id, {
      name: name.trim(),
      includeInTotal,
      ...(isGold
        ? { totalGrams: parseFloat(grams.replace(",", ".")) || 0 }
        : { initialBalance: parseRupiahInput(balanceInput) }),
    });
    navigation.goBack();
  };

  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";

  return (
    <Screen
      surface
      header={<ScreenHeader title="Edit Dompet" />}
      footer={<PrimaryButton label="Simpan Perubahan" onPress={submit} disabled={!canSubmit} />}
    >
      <View className="mb-5 flex-row items-center gap-3 border-b border-saldio-border pb-4 dark:border-saldio-dark-border">
        <WalletBadge name={wallet.name} template={wallet.template} type={wallet.type} size={40} />
        <View className="flex-1">
          <Text className="font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">{wallet.name}</Text>
          <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
            {isGold ? "Dompet emas" : wallet.type === "cash" ? "Uang tunai" : "Rekening bank"}
          </Text>
        </View>
      </View>

      <FieldLabel>Nama dompet</FieldLabel>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Nama dompet"
        placeholderTextColor={placeholderColor}
        className={`${INPUT_BOX} h-12 px-3.5 font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink`}
      />

      <View className="mt-5">
        <FieldLabel>{isGold ? "Gram awal" : "Saldo awal"}</FieldLabel>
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
