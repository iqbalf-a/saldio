import React, { useState, useMemo } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen, ScreenHeader } from "../components/Screen";
import { ListGroup } from "../components/ListGroup";
import { MonthPicker } from "../components/MonthPicker";
import { DonutChart } from "../components/charts/DonutChart";
import { shadeOf } from "../lib/shades";
import { useDarkColor } from "../lib/darkColors";
import { PrimaryButton } from "../components/PrimaryButton";
import { useAppData } from "../state/AppDataContext";
import { allCategories } from "../lib/categories";
import { availableMonths } from "../lib/walletFeed";
import { categorySpendForMonth, monthTotalExpense } from "../lib/reports";
import { currentYearMonth, formatRupiah, toISODate, toYearMonth } from "../lib/format";
import type { HomeScreenProps } from "../navigation/types";
import { useTheme } from '../components/ThemeProvider';
import { CategoryIcon } from "../components/CategoryIcon";
import { FieldLabel, INPUT_BOX } from "../components/Form";
import { Band, SectionHeader, TABULAR } from "../components/Section";

export function BudgetScreen({ navigation }: HomeScreenProps<"Budget">) {
  const { data, setCategoryBudget, removeCategoryBudget } = useAppData();
  const { isDark } = useTheme();
  const blue = useDarkColor("blue");
  const muted = useDarkColor("muted");
  const customCats = data.customCategories ?? [];
  const cats = useMemo(() => allCategories(customCats), [customCats]);
  const budgets = data.categoryBudgets ?? [];

  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [limitInput, setLimitInput] = useState("");

  const months = useMemo(() => availableMonths(data.transactions ?? []), [data.transactions]);
  const [ym, setYm] = useState(currentYearMonth());

  const categorySpend = useMemo(
    () => categorySpendForMonth(data.transactions ?? [], ym),
    [data.transactions, ym]
  );
  const spentMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of categorySpend) map[c.categoryKey] = c.amount;
    return map;
  }, [categorySpend]);

  const donutSlices = useMemo(
    () =>
      categorySpend.map((c, i) => ({
        label: cats.find((x) => x.key === c.categoryKey)?.label ?? c.categoryKey,
        value: c.amount,
        color: shadeOf(blue, i),
      })),
    [categorySpend, cats, blue]
  );
  const monthTotal = useMemo(
    () => categorySpend.reduce((sum, c) => sum + c.amount, 0),
    [categorySpend]
  );

  const prevYm = useMemo(() => {
    const [y, m] = ym.split("-").map(Number);
    return toYearMonth(toISODate(new Date(y, m - 2, 1)));
  }, [ym]);
  const prevMonthTotal = useMemo(
    () => monthTotalExpense(data.transactions ?? [], prevYm),
    [data.transactions, prevYm]
  );
  const totalChangePct = useMemo(() => {
    if (prevMonthTotal === 0) return null;
    return Math.round(((monthTotal - prevMonthTotal) / prevMonthTotal) * 1000) / 10;
  }, [monthTotal, prevMonthTotal]);

  const handleSave = () => {
    if (!selectedCat) return;
    const lim = parseInt(limitInput.replace(/\D/g, ""), 10);
    if (!lim || lim <= 0) return;
    setCategoryBudget(selectedCat, lim);
    setSelectedCat(null);
    setLimitInput("");
  };

  const startSet = (catKey: string) => {
    const existing = budgets.find((b) => b.categoryKey === catKey);
    setSelectedCat(catKey);
    setLimitInput(existing ? String(existing.limit) : "");
  };

  const budgetCats = cats.filter(
    (c) => c.key !== "Emas" && c.key !== "Transfer" && (budgets.some((b) => b.categoryKey === c.key) || (spentMap[c.key] ?? 0) > 0)
  );

  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";
  const plain = (n: number) => formatRupiah(n).replace(/^Rp\s?/, "");

  return (
    <Screen surface header={<ScreenHeader title="Budget Kategori" right={<MonthPicker value={ym} options={months} onChange={setYm} />} />}>
      <Text className="font-sans text-[13.5px] leading-5 text-saldio-muted dark:text-saldio-dark-muted">
        {budgets.length} budget aktif · limit berlaku sama tiap bulan, hanya realisasinya yang berubah.
      </Text>

      {donutSlices.length > 0 && (
        <View className="mt-2">
          <View className="flex-row items-center justify-between pb-3 pt-4">
            <Text className="font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">Pengeluaran per kategori</Text>
            {totalChangePct !== null && (
              <Text
                style={TABULAR}
                className={`font-sans text-[13px] ${
                  totalChangePct > 0 ? "text-saldio-red dark:text-saldio-dark-red" : "text-saldio-green dark:text-saldio-dark-green"
                }`}
              >
                {totalChangePct >= 0 ? "+" : "−"}
                {String(Math.abs(totalChangePct)).replace(".", ",")}% vs bln lalu
              </Text>
            )}
          </View>
          <View className="flex-row items-center gap-4">
            <DonutChart slices={donutSlices} centerTop={plain(monthTotal)} centerBottom="total" />
            <View className="flex-1 gap-2">
              {donutSlices.slice(0, 6).map((s, i) => (
                <View key={i} className="flex-row items-center gap-2">
                  <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <Text className="flex-1 font-sans text-[13px] text-saldio-soft dark:text-saldio-dark-soft" numberOfLines={1}>
                    {s.label}
                  </Text>
                  <Text style={TABULAR} className="font-sans-medium text-[13px] text-saldio-ink dark:text-saldio-dark-ink">
                    {plain(s.value)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      <Band className="mt-5" />

      {/* Form set budget */}
      {selectedCat && (
        <View className="mt-4 rounded-xl border border-saldio-border p-4 dark:border-saldio-dark-border">
          <Text className="mb-4 font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
            Budget {cats.find((c) => c.key === selectedCat)?.label ?? selectedCat}
          </Text>
          <FieldLabel>Limit per bulan</FieldLabel>
          <View className={`${INPUT_BOX} h-12 flex-row items-center gap-1.5 px-3.5`}>
            <Text className="font-sans-medium text-[15px] text-saldio-muted dark:text-saldio-dark-muted">Rp</Text>
            <TextInput
              value={limitInput ? plain(parseInt(limitInput.replace(/\D/g, ""), 10) || 0) : ""}
              onChangeText={(v) => setLimitInput(v.replace(/\D/g, ""))}
              placeholder="500.000"
              placeholderTextColor={placeholderColor}
              keyboardType="numeric"
              style={{ ...TABULAR, minWidth: 0 }}
              className="flex-1 font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink"
              autoFocus
            />
          </View>
          <View className="mt-5 flex-row gap-3">
            <Pressable
              onPress={() => { setSelectedCat(null); setLimitInput(""); }}
              className="h-12 flex-1 items-center justify-center rounded-[10px] border border-saldio-border active:opacity-80 dark:border-saldio-dark-border"
            >
              <Text className="font-sans-semibold text-[15px] text-saldio-soft dark:text-saldio-dark-soft">Batal</Text>
            </Pressable>
            <View className="flex-1">
              <PrimaryButton
                label="Simpan"
                onPress={handleSave}
                disabled={!limitInput || !parseInt(limitInput.replace(/\D/g, ""), 10)}
              />
            </View>
          </View>
        </View>
      )}

      {budgetCats.length === 0 ? (
        <View className="items-center px-6 py-12">
          <Ionicons name="pie-chart-outline" size={34} color={muted} />
          <Text className="mt-3 font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">Belum ada budget</Text>
          <Text className="mt-1 text-center font-sans text-[13.5px] leading-5 text-saldio-muted dark:text-saldio-dark-muted">
            Tetapkan budget bulanan per kategori untuk mengontrol pengeluaran.
          </Text>
        </View>
      ) : (
        <SectionHeader title="Kategori" />
      )}

      <ListGroup flush inset={70}>
        {budgetCats.map((cat) => {
          const budget = budgets.find((b) => b.categoryKey === cat.key);
          const spent = spentMap[cat.key] ?? 0;
          const limit = budget?.limit ?? 0;
          const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
          const over = limit > 0 && spent > limit;

          return (
            <Pressable
              key={cat.key}
              onPress={() => startSet(cat.key)}
              accessibilityLabel={`${budget ? "Edit" : "Atur"} budget ${cat.label}`}
              className="flex-row items-center gap-3.5 px-5 py-3 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
            >
              <CategoryIcon category={cat.key} size={36} />
              <View className="flex-1">
                <View className="flex-row items-baseline justify-between gap-2">
                  <Text numberOfLines={1} className="flex-1 font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                    {cat.label}
                  </Text>
                  {limit > 0 ? (
                    <Text
                      style={TABULAR}
                      className={`font-sans-medium text-[13.5px] ${over ? "text-saldio-red dark:text-saldio-dark-red" : "text-saldio-soft dark:text-saldio-dark-soft"}`}
                    >
                      {Math.round((spent / limit) * 100)}%
                    </Text>
                  ) : (
                    <Text className="font-sans-medium text-[13.5px] text-saldio-blue dark:text-saldio-dark-blue">Atur</Text>
                  )}
                </View>
                <Text style={TABULAR} className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                  {plain(spent)}
                  {limit > 0 ? ` dari ${plain(limit)}` : " terpakai"}
                  {over ? ` · lebih ${plain(spent - limit)}` : ""}
                </Text>
                {limit > 0 && (
                  <View className="mt-2 h-1.5 rounded-full bg-saldio-bg dark:bg-saldio-dark-bg">
                    <View
                      className={`h-1.5 rounded-full ${over ? "bg-saldio-red dark:bg-saldio-dark-red" : "bg-saldio-blue dark:bg-saldio-dark-blue"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </View>
                )}
              </View>
              {budget ? (
                <Pressable
                  hitSlop={8}
                  onPress={() => removeCategoryBudget(cat.key)}
                  accessibilityLabel={`Hapus budget ${cat.label}`}
                  className="h-8 w-6 items-center justify-center active:opacity-60"
                >
                  <Ionicons name="close" size={17} color={muted} />
                </Pressable>
              ) : null}
            </Pressable>
          );
        })}
      </ListGroup>
    </Screen>
  );
}
