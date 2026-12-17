import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "../components/Screen";
import { MonthPicker } from "../components/MonthPicker";
import { ListGroup } from "../components/ListGroup";
import { FilterChip, TABULAR } from "../components/Section";
import { TxListRow } from "../components/TxListRow";
import { useDeleteWithUndo } from "../state/useDeleteWithUndo";
import { ExpenseCalendar } from "../components/charts/ExpenseCalendar";
import { formatDayLabel, formatRupiah, formatSignedRupiah } from "../lib/format";
import { availableMonths } from "../lib/walletFeed";
import { groupByDay } from "../lib/balances";
import { dailyNetChange } from "../lib/reports";
import type { Transaction } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import { useDarkColor } from "../lib/darkColors";
import type { MainTabsParamList } from "../navigation/types";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { categoryLabel } from "../lib/categories";

type Nav = BottomTabScreenProps<MainTabsParamList, "Riwayat">;

export function HistoryScreen({ navigation }: Nav) {
  const { data } = useAppData();
  const deleteWithUndo = useDeleteWithUndo();
  const [walletFilter, setWalletFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const muted = useDarkColor("muted");
  const soft = useDarkColor("soft");

  const allDates = useMemo(() => data.transactions, [data.transactions]);
  const months = useMemo(() => availableMonths(allDates), [allDates]);
  const [month, setMonth] = useState(months[0]);
  const activeMonth = months.includes(month) ? month : months[0];

  const feed: Transaction[] = useMemo(() => {
    let base = data.transactions
      .filter((t) => t.date.startsWith(activeMonth))
      .sort((a, b) => b.date.localeCompare(a.date));
    if (walletFilter !== "all") {
      base = base.filter((t) => t.walletId === walletFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      base = base.filter((t) => {
        const note = (t.note || "").toLowerCase();
        const category = categoryLabel(t.category, data.customCategories).toLowerCase();
        const amount = t.amount ? String(t.amount) : "";
        const grams = t.grams ? String(t.grams) : "";
        return note.includes(q) || category.includes(q) || amount.includes(q) || grams.includes(q);
      });
    }
    return base;
  }, [data, activeMonth, walletFilter, search]);

  // Kalender & daftar-per-tanggal diturunkan dari `feed` yang sama (bulan +
  // filter dompet + pencarian) agar warna sel kalender selalu konsisten
  // dengan transaksi yang muncul saat tanggalnya diketuk. `includeInTotal`
  // sengaja tidak dipakai di sini — itu konsep Total Aset (lihat Aset),
  // bukan aturan tampilan Riwayat.
  const dailyTotals = useMemo(
    () => dailyNetChange(feed, activeMonth),
    [feed, activeMonth]
  );

  const selectedDayItems = useMemo(() => {
    if (!selectedDate) return [];
    return feed.filter((t) => t.date === selectedDate);
  }, [feed, selectedDate]);

  useEffect(() => {
    setSelectedDate(null);
  }, [activeMonth, walletFilter]);

  const groups = useMemo(() => groupByDay(feed), [feed]);

  const { inflow, outflow } = useMemo(() => {
    let inn = 0;
    let out = 0;
    for (const t of feed) {
      if (t.type === "income") inn += t.amount ?? 0;
      else if (t.type === "expense") out += t.amount ?? 0;
    }
    return { inflow: inn, outflow: out };
  }, [feed]);

  const filters = [{ id: "all", label: "Semua dompet" }].concat(
    data.wallets.map((w) => ({ id: w.id, label: w.name.split(" ")[0] }))
  );

  const renderRow = (t: Transaction) => {
    const wallet = data.wallets.find((w) => w.id === t.walletId);
    return (
      <TxListRow
        key={t.id}
        tx={t}
        walletTag={walletFilter === "all" ? wallet?.name : undefined}
        onEdit={() =>
          navigation.navigate("Beranda", {
            screen: "AddTransaction",
            params: { walletId: t.walletId, transactionId: t.id },
          })
        }
        onDelete={() => deleteWithUndo([t.id])}
      />
    );
  };

  const header = (
    <View className="px-5">
      <View className="mb-2.5 flex-row items-center justify-between">
        <Text className="font-sans-semibold text-[20px] text-saldio-ink dark:text-saldio-dark-ink">Riwayat</Text>
        <Pressable
          onPress={() => setViewMode(viewMode === "list" ? "calendar" : "list")}
          hitSlop={10}
          accessibilityLabel={viewMode === "list" ? "Tampilan kalender" : "Tampilan daftar"}
          className="active:opacity-60"
        >
          <Ionicons name={viewMode === "list" ? "calendar-outline" : "list-outline"} size={22} color={soft} />
        </Pressable>
      </View>
      <View className="mb-2.5 h-10 flex-row items-center gap-2 rounded-xl bg-saldio-bg px-3 dark:bg-saldio-dark-bg">
        <Ionicons name="search" size={17} color={muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari catatan, kategori, nominal…"
          placeholderTextColor={muted}
          accessibilityLabel="Cari transaksi"
          className="flex-1 font-sans text-[14px] text-saldio-ink dark:text-saldio-dark-ink"
        />
        {search ? (
          <Pressable onPress={() => setSearch("")} hitSlop={8} accessibilityLabel="Hapus pencarian">
            <Ionicons name="close-circle" size={18} color={muted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const chips = (
    <ScrollView key="chips" horizontal showsHorizontalScrollIndicator={false} className="grow-0 pb-3 pl-5">
      <View className="flex-row items-center gap-2 pr-5">
        <MonthPicker value={activeMonth} options={months} onChange={setMonth} />
        {filters.map((f) => (
          <FilterChip key={f.id} label={f.label} active={walletFilter === f.id} onPress={() => setWalletFilter(f.id)} />
        ))}
      </View>
    </ScrollView>
  );
  if (viewMode === "calendar") {
    return (
      <Screen surface padded={false} header={header}>
        {chips}
        <View className="px-5">
          <ExpenseCalendar
            yearMonth={activeMonth}
            dailyTotals={dailyTotals}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
          <View className="mt-4">
            {!selectedDate ? (
              <View className="items-center px-6 py-8">
                <Ionicons name="calendar-outline" size={24} color={muted} />
                <Text className="mt-3 text-center font-sans text-sm text-saldio-muted dark:text-saldio-dark-muted">
                  Ketuk salah satu tanggal untuk lihat transaksinya.
                </Text>
              </View>
            ) : selectedDayItems.length === 0 ? (
              <View className="items-center px-6 py-8">
                <Text className="text-center font-sans text-sm text-saldio-muted dark:text-saldio-dark-muted">
                  Tidak ada transaksi di tanggal ini.
                </Text>
              </View>
            ) : (
              <ListGroup flush inset={67}>{selectedDayItems.map(renderRow)}</ListGroup>
            )}
          </View>
        </View>
      </Screen>
    );
  }

  // Anak langsung ScrollView: [chips, ringkasan, (label tanggal, kartu hari)…].
  // Label tanggal menempel di atas saat di-scroll (stickyHeaderIndices).
  const summary = (
    <View
      key="summary"
      className="flex-row items-center justify-between border-t border-saldio-border px-5 py-2.5 dark:border-saldio-dark-border"
    >
      <Text className="font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
        Masuk{" "}
        <Text style={TABULAR} className="font-sans-semibold text-saldio-green dark:text-saldio-dark-green">
          +{formatRupiah(inflow).replace("Rp", "")}
        </Text>
      </Text>
      <Text className="font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
        Keluar{" "}
        <Text style={TABULAR} className="font-sans-semibold text-saldio-ink dark:text-saldio-dark-ink">
          −{formatRupiah(outflow).replace("Rp", "")}
        </Text>
      </Text>
    </View>
  );

  const items: React.ReactElement[] = [chips, summary];
  const sticky: number[] = [];
  if (groups.length === 0) {
    items.push(
      <View key="empty" className="items-center border-t-8 border-saldio-bg px-6 py-10 dark:border-saldio-dark-bg">
        <Ionicons name="receipt-outline" size={26} color={muted} />
        <Text className="mt-4 text-center font-sans text-sm text-saldio-muted dark:text-saldio-dark-muted">
          {search ? "Tidak ada transaksi yang cocok." : "Belum ada transaksi di bulan ini."}
        </Text>
      </View>
    );
  } else {
    for (const g of groups) {
      sticky.push(items.length);
      items.push(
        <View
          key={`h_${g.date}`}
          className="flex-row items-center justify-between bg-saldio-bg px-5 pb-2 pt-3 dark:bg-saldio-dark-bg"
        >
          <Text className="font-sans-semibold text-[13px] text-saldio-muted dark:text-saldio-dark-muted">{formatDayLabel(g.date)}</Text>
          <Text
            style={TABULAR}
            className={`font-sans-semibold text-[13px] ${
              g.subtotal > 0 ? "text-saldio-green dark:text-saldio-dark-green" : "text-saldio-muted dark:text-saldio-dark-muted"
            }`}
          >
            {formatSignedRupiah(g.subtotal).replace("Rp", "").replace("-", "−")}
          </Text>
        </View>
      );
      items.push(
        <View key={`g_${g.date}`}>
          <ListGroup inset={67}>{g.items.map(renderRow)}</ListGroup>
        </View>
      );
    }
  }

  return (
    <Screen surface padded={false} header={header} stickyHeaderIndices={sticky}>
      {items}
    </Screen>
  );
}