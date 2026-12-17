import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { DatePickerField } from "../components/DatePickerField";
import { formatRupiah, toISODate } from "../lib/format";
import { latestGoldPrice } from "../lib/balances";
import { useAppData } from "../state/AppDataContext";
import type { HomeScreenProps } from "../navigation/types";
import { useTheme } from "../components/ThemeProvider";
import { FieldLabel, Note } from "../components/Form";
import { TABULAR } from "../components/Section";

function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}
function withDots(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function UpdateGoldPriceScreen({ navigation }: HomeScreenProps<"UpdateGoldPrice">) {
  const { data, addGoldPrice } = useAppData();
  const current = latestGoldPrice(data);
  const [priceDigits, setPriceDigits] = useState("");
  const [date, setDate] = useState(toISODate(new Date()));

  const price = parseInt(priceDigits || "0", 10);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const dateExists = data.goldPriceLog.some((p) => p.date === date);
  const canSubmit = price > 0 && validDate && !dateExists;

  const { isDark } = useTheme();
  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";

  return (
    <Screen
      surface
      header={<ScreenHeader title="Perbarui Harga Emas" />}
      footer={
        <PrimaryButton
          label="Simpan Harga"
          disabled={!canSubmit}
          onPress={() => {
            addGoldPrice({ date, pricePerGram: price });
            navigation.goBack();
          }}
        />
      }
    >
      <View className="border-b border-saldio-border pb-2 dark:border-saldio-dark-border">
        <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">Harga per gram</Text>
        <View className="mt-1 flex-row items-center gap-1.5">
          <Text className="font-sans-semibold text-[22px] text-saldio-muted dark:text-saldio-dark-muted">Rp</Text>
          <TextInput
            value={withDots(priceDigits)}
            onChangeText={(v) => setPriceDigits(digitsOnly(v))}
            placeholder={current ? withDots(String(current.pricePerGram)) : "1.485.000"}
            keyboardType="number-pad"
            autoFocus
            accessibilityLabel="Harga per gram"
            placeholderTextColor={placeholderColor}
            style={{ ...TABULAR, minWidth: 0 }}
            className="flex-1 font-sans-semibold text-[32px] text-saldio-ink dark:text-saldio-dark-ink"
          />
        </View>
      </View>
      {current ? (
        <Text style={TABULAR} className="mt-2 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
          Harga saat ini {formatRupiah(current.pricePerGram)}/g
        </Text>
      ) : null}

      <View className="mt-6">
        <FieldLabel>Tanggal</FieldLabel>
        <DatePickerField value={date} onChange={setDate} />
      </View>

      {dateExists ? (
        <Note icon="alert-circle-outline" tone="danger" className="mt-3">
          Harga untuk tanggal ini sudah ada. Pilih tanggal lain atau perbarui entri yang sudah ada.
        </Note>
      ) : null}

      <Note className="mt-5">
        Masukkan harga per gram terbaru dari Pegadaian. Nilai seluruh dompet emasmu akan mengikuti harga ini, dan
        perubahannya tercatat di riwayat harga.
      </Note>
    </Screen>
  );
}
