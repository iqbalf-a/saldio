import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, type CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Screen } from "../components/Screen";
import { ListGroup } from "../components/ListGroup";
import { EmptyState } from "../components/EmptyState";
import { ActionMenu } from "../components/ActionMenu";
import { TxListRow } from "../components/TxListRow";
import { CategoryIcon } from "../components/CategoryIcon";
import { Band, SectionHeader, TABULAR } from "../components/Section";
import { useDeleteWithUndo } from "../state/useDeleteWithUndo";
import { TOAST_CLEARANCE, useToast, useToastVisible } from "../components/Toast";
import { formatCompactRupiah, formatMonthLabel, formatRupiah, toISODate } from "../lib/format";
import { netWorth } from "../lib/balances";
import { categoryLabel } from "../lib/categories";
import { upcomingBills } from "../lib/recurring";
import { categorySpendForMonth } from "../lib/reports";
import { walletSupportsPdfImport } from "../lib/templates";
import { useDarkColor } from "../lib/darkColors";
import { useAppData } from "../state/AppDataContext";
import { useAuth } from "../state/AuthContext";
import { useTheme } from "../components/ThemeProvider";
import type { HomeStackParamList, MainTabsParamList } from "../navigation/types";

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList>,
  BottomTabNavigationProp<MainTabsParamList>
>;

function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 19) return "Selamat sore";
  return "Selamat malam";
}

function QuickAction({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  const blue = useDarkColor("blue");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="flex-1 items-center py-1 active:opacity-60"
    >
      <Ionicons name={icon as never} size={24} color={blue} />
      <Text className="mt-1.5 font-sans text-[12.5px] text-saldio-soft dark:text-saldio-dark-soft" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { data, authError, recordRecurring } = useAppData();
  const deleteWithUndo = useDeleteWithUndo();
  const toast = useToast();
  const toastVisible = useToastVisible();
  const { profile } = useAuth();
  const [hidden, setHidden] = useState(false);
  const [pdfMenuOpen, setPdfMenuOpen] = useState(false);
  const soft = useDarkColor("soft");
  const blue = useDarkColor("blue");
  const { isDark } = useTheme();

  const total = netWorth(data);
  const mask = (s: string) => (hidden ? "Rp••••••••" : s);

  // Ringkasan bulan berjalan, supaya kondisi bulan ini terlihat tanpa pindah tab.
  const today = new Date();
  const todayISO = toISODate(today);
  const bills = upcomingBills(data, todayISO);
  const month = todayISO.slice(0, 7);
  const monthName = formatMonthLabel(month).split(" ")[0];
  const monthSummary = useMemo(() => {
    let inn = 0;
    let out = 0;
    const countByCat = new Map<string, number>();
    for (const t of data.transactions) {
      if (!t.date.startsWith(month)) continue;
      if (t.type === "income") inn += t.amount ?? 0;
      else if (t.type === "expense") {
        out += t.amount ?? 0;
        const key = t.category || "Lainnya";
        countByCat.set(key, (countByCat.get(key) ?? 0) + 1);
      }
    }
    const byCat = categorySpendForMonth(data.transactions, month);
    const spentByCategory = new Map(byCat.map((c) => [c.categoryKey, c.amount]));
    const budgets = (data.categoryBudgets ?? []).map((budget) => ({
      ...budget,
      spent: spentByCategory.get(budget.categoryKey) ?? 0,
    }));
    const budgetLimit = budgets.reduce((sum, b) => sum + b.limit, 0);
    const budgetSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
    const alerts = budgets
      .filter(({ spent, limit }) => limit > 0 && spent > limit * 0.8)
      .sort((a, b) => b.spent / b.limit - a.spent / a.limit);
    return { inn, out, byCat, countByCat, alerts, budgetLimit, budgetLeft: budgetLimit - budgetSpent };
  }, [data.transactions, data.categoryBudgets, month]);

  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - today.getDate() + 1;
  const perDay = monthSummary.budgetLeft > 0 ? monthSummary.budgetLeft / daysLeft : 0;

  const recent = useMemo(
    () =>
      data.transactions
        .map((t, i) => ({ t, i }))
        .sort((a, b) => (a.t.date === b.t.date ? b.i - a.i : a.t.date < b.t.date ? 1 : -1))
        .slice(0, 4)
        .map((x) => x.t),
    [data.transactions]
  );

  const pdfWallets = data.wallets.filter((w) => w.type !== "gold" && walletSupportsPdfImport(w));
  const goldWallet = data.wallets.find((w) => w.type === "gold");

  const openPdfImport = () => {
    if (pdfWallets.length === 1) navigation.navigate("ImportPdf", { walletId: pdfWallets[0].id });
    else if (pdfWallets.length > 1) setPdfMenuOpen(true);
    else toast({ message: "Belum ada dompet bank yang mendukung impor PDF" });
  };

  const header = (
    <View className="mb-2 flex-row items-center justify-between">
      <View>
        <Text className="font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">{greeting()},</Text>
        <Text className="mt-0.5 font-sans-semibold text-[19px] text-saldio-ink dark:text-saldio-dark-ink">
          {profile?.name ?? "Pengguna"}
        </Text>
      </View>
      <View className="flex-row items-center gap-4">
        <Pressable
          hitSlop={8}
          onPress={() => setHidden((v) => !v)}
          accessibilityLabel={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
          className="active:opacity-60"
        >
          <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={22} color={soft} />
        </Pressable>
        <Pressable
          hitSlop={8}
          onPress={() => navigation.navigate("Profil")}
          accessibilityLabel="Profil"
          className="active:opacity-60"
        >
          <Ionicons name="person-circle-outline" size={24} color={soft} />
          {authError ? <View className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-saldio-red" /> : null}
        </Pressable>
      </View>
    </View>
  );

  if (data.wallets.length === 0) {
    return (
      <Screen surface header={header}>
        <View className="mt-6">
          <EmptyState
            icon="wallet"
            title="Belum ada dompet"
            description="Buat dompet pertamamu — rekening bank, uang tunai, atau tabungan emas."
            actionLabel="Tambah Dompet"
            onAction={() => navigation.navigate("AddWallet")}
          />
        </View>
      </Screen>
    );
  }

  const topCats = monthSummary.byCat.slice(0, 3);

  return (
    <View className="flex-1">
      {/* Tombol + melayang: beri ruang agar baris terakhir tetap terlihat. */}
      <Screen surface header={header} bottomInset={88}>
        {/* Total saldo */}
        <Text className="mt-2 font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Total saldo</Text>
        <Text
          style={TABULAR}
          className="mt-1 font-sans-semibold text-[30px] leading-[38px] tracking-tight text-saldio-ink dark:text-saldio-dark-ink"
        >
          {mask(formatRupiah(total))}
        </Text>
        <View className="mt-3.5 flex-row justify-between">
          <View>
            <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Masuk {monthName}</Text>
            <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[16px] text-saldio-green dark:text-saldio-dark-green">
              {hidden ? "••••" : `+${formatRupiah(monthSummary.inn).replace("Rp", "")}`}
            </Text>
          </View>
          <View className="items-end">
            <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Keluar {monthName}</Text>
            <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">
              {hidden ? "••••" : `−${formatRupiah(monthSummary.out).replace("Rp", "")}`}
            </Text>
          </View>
        </View>

        {/* Budget + aksi cepat dalam satu kotak bergaris tipis */}
        <View className="mt-4 rounded-xl border border-saldio-border dark:border-saldio-dark-border">
          <Pressable
            onPress={() => navigation.navigate("Budget")}
            accessibilityLabel="Buka budget kategori"
            className="flex-row items-center justify-between px-4 py-3 active:opacity-70"
          >
            {monthSummary.budgetLimit > 0 ? (
              <View className="flex-1">
                <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">
                  Sisa budget {monthName} ›
                </Text>
                <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[17px] text-saldio-ink dark:text-saldio-dark-ink">
                  <Text className={monthSummary.budgetLeft < 0 ? "text-saldio-red dark:text-saldio-dark-red" : ""}>
                    {hidden ? "••••" : formatRupiah(monthSummary.budgetLeft).replace("Rp", "")}
                  </Text>
                  {perDay > 0 && !hidden ? (
                    <Text className="font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                      {"  "}· ±{formatCompactRupiah(perDay)}/hari
                    </Text>
                  ) : null}
                </Text>
              </View>
            ) : (
              <View className="flex-1">
                <Text className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">Budget {monthName}</Text>
                <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                  Batasi pengeluaran per kategori
                </Text>
              </View>
            )}
            <View className="rounded-full bg-saldio-sky px-3.5 py-1.5 dark:bg-saldio-dark-sky">
              <Text className="font-sans-semibold text-[13px] text-saldio-blue dark:text-saldio-dark-blue">
                {monthSummary.budgetLimit > 0 ? "Atur" : "Buat"}
              </Text>
            </View>
          </Pressable>
          <View className="flex-row border-t border-saldio-border px-1 py-3 dark:border-saldio-dark-border">
            <QuickAction icon="document-text-outline" label="Impor PDF" onPress={openPdfImport} />
            <QuickAction icon="pie-chart-outline" label="Budget" onPress={() => navigation.navigate("Budget")} />
            <QuickAction icon="repeat-outline" label="Berulang" onPress={() => navigation.navigate("Recurring")} />
            {goldWallet ? (
              <QuickAction
                icon="server-outline"
                label="Harga emas"
                onPress={() => navigation.navigate("UpdateGoldPrice", { walletId: goldWallet.id })}
              />
            ) : (
              <QuickAction icon="pricetags-outline" label="Kategori" onPress={() => navigation.navigate("ManageCategories")} />
            )}
          </View>
        </View>

        {bills.length > 0 || monthSummary.alerts.length > 0 ? (
          <>
            <Band className="mt-4" />
            <SectionHeader title="Pengingat" />
            <ListGroup flush inset={67}>
              {bills.map(({ bill, days }) => (
                <View key={bill.id} className="flex-row items-center gap-3 px-5 py-3">
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-saldio-sky dark:bg-saldio-dark-sky">
                    <Ionicons name="calendar-outline" size={19} color={blue} />
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={1} className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                      {bill.title}
                    </Text>
                    <Text style={TABULAR} className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                      Jatuh tempo {days === 0 ? "hari ini" : days === 1 ? "besok" : `${days} hari lagi`} · {mask(formatRupiah(bill.amount))}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Catat ${bill.title}`}
                    hitSlop={6}
                    onPress={() => {
                      const undo = recordRecurring(bill);
                      toast({ message: `${bill.title} tercatat`, icon: "checkmark-circle", actionLabel: "Batalkan", onAction: undo });
                    }}
                    className="rounded-full bg-saldio-sky px-3.5 py-2 active:opacity-70 dark:bg-saldio-dark-sky"
                  >
                    <Text className="font-sans-semibold text-[13px] text-saldio-blue dark:text-saldio-dark-blue">Catat</Text>
                  </Pressable>
                </View>
              ))}
              {monthSummary.alerts.map(({ categoryKey, spent, limit }) => (
                <Pressable
                  key={categoryKey}
                  accessibilityRole="button"
                  onPress={() => navigation.navigate("Budget")}
                  className="flex-row items-center gap-3 px-5 py-3 active:opacity-70"
                >
                  <CategoryIcon category={categoryKey} size={36} />
                  <View className="flex-1">
                    <Text numberOfLines={1} className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                      Budget {categoryLabel(categoryKey, data.customCategories)}
                    </Text>
                    <Text style={TABULAR} className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                      {spent > limit ? `Melebihi batas ${mask(formatRupiah(spent - limit))}` : `Sisa ${mask(formatRupiah(limit - spent))}`}
                    </Text>
                  </View>
                  <Text style={TABULAR} className="font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                    {Math.round((spent / limit) * 100)}%
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={soft} />
                </Pressable>
              ))}
            </ListGroup>
          </>
        ) : null}

        {/* Pengeluaran per kategori bulan ini */}
        {topCats.length > 0 ? (
          <>
            <Band className="mt-4" />
            <SectionHeader title="Pengeluaran per kategori" action="Lihat" onAction={() => navigation.navigate("Budget")} />
            <ListGroup flush inset={67}>
              {topCats.map((c) => {
                const pct = monthSummary.out > 0 ? Math.round((c.amount / monthSummary.out) * 100) : 0;
                const count = monthSummary.countByCat.get(c.categoryKey) ?? 0;
                return (
                  <View key={c.categoryKey} className="min-h-[62px] flex-row items-center gap-3 px-5 py-2.5">
                    <CategoryIcon category={c.categoryKey} size={38} />
                    <View className="flex-1">
                      <Text className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                        {categoryLabel(c.categoryKey, data.customCategories)}
                      </Text>
                      <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                        {pct}% · {count} transaksi
                      </Text>
                    </View>
                    <Text style={TABULAR} className="font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                      {hidden ? "••••" : formatRupiah(c.amount).replace("Rp", "")}
                    </Text>
                  </View>
                );
              })}
            </ListGroup>
          </>
        ) : null}

        {/* Transaksi terakhir */}
        {recent.length > 0 ? (
          <>
            <Band />
            <SectionHeader title="Transaksi terakhir" action="Lihat semua" onAction={() => navigation.navigate("Riwayat")} />
            <ListGroup flush inset={67}>
              {recent.map((t) => (
                <TxListRow
                  key={t.id}
                  tx={t}
                  walletTag={data.wallets.find((x) => x.id === t.walletId)?.name}
                  hideAmount={hidden}
                  onEdit={() => navigation.navigate("AddTransaction", { walletId: t.walletId, transactionId: t.id })}
                  onDelete={() => deleteWithUndo([t.id])}
                />
              ))}
            </ListGroup>
          </>
        ) : null}
      </Screen>

      <ActionMenu
        visible={pdfMenuOpen}
        onClose={() => setPdfMenuOpen(false)}
        items={pdfWallets.map((w) => ({
          label: `Impor ke ${w.name}`,
          icon: "document-text",
          onPress: () => {
            setPdfMenuOpen(false);
            navigation.navigate("ImportPdf", { walletId: w.id });
          },
        }))}
      />

      {/* FAB catat transaksi — aksi paling sering; dompet dipilih di form */}
      <Pressable
        accessibilityLabel="Catat transaksi"
        onPress={() => navigation.navigate("AddTransaction", {})}
        style={{ bottom: 20 + (toastVisible ? TOAST_CLEARANCE : 0) }}
        className="absolute right-5 h-[54px] w-[54px] items-center justify-center rounded-full bg-saldio-blue shadow-lg active:opacity-85 dark:bg-saldio-dark-blue"
      >
        <Ionicons name="add" size={28} color={isDark ? "#0B0C0D" : "#FFFFFF"} />
      </Pressable>
    </View>
  );
}
