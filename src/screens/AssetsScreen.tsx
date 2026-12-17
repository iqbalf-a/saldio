import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Screen } from "../components/Screen";
import { ListGroup } from "../components/ListGroup";
import { WalletBadge } from "../components/WalletBadge";
import { DonutChart } from "../components/charts/DonutChart";
import { Sparkline } from "../components/charts/Sparkline";
import { NetWorthTrendCard } from "../components/NetWorthTrendCard";
import { EmptyState } from "../components/EmptyState";
import { ActionMenu } from "../components/ActionMenu";
import { Band, FilterChip, SectionHeader, TABULAR } from "../components/Section";
import { formatCompactRupiah, formatGrams, formatRupiah } from "../lib/format";
import {
  goldGrams,
  goldTotal,
  isIncludedInTotal,
  latestGoldPrice,
  liquidTotal,
  netWorth,
  totalGoldGrams,
  walletBalance,
  walletBalanceSeries,
} from "../lib/balances";
import { WALLET_TEMPLATES } from "../lib/templates";
import { hapticLongPress } from "../lib/haptics";
import { useDarkColor } from "../lib/darkColors";
import { shadeOf } from "../lib/shades";
import type { Wallet } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import type { MainTabsParamList } from "../navigation/types";

type Nav = BottomTabNavigationProp<MainTabsParamList>;

type Kind = "all" | "bank" | "cash" | "gold";
const KINDS: { key: Kind; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "bank", label: "Bank" },
  { key: "cash", label: "Tunai" },
  { key: "gold", label: "Emas" },
];

function kindOf(w: Wallet): Exclude<Kind, "all"> {
  if (w.type === "gold") return "gold";
  if (w.type === "cash" || (w.template === "custom" && w.type !== "bank")) return "cash";
  return "bank";
}

function percent(value: number, base: number): string {
  if (base <= 0) return "0%";
  return `${String(Math.round((value / base) * 1000) / 10).replace(".", ",")}%`;
}

export function AssetsScreen() {
  const navigation = useNavigation<Nav>();
  const { data, moveWallet } = useAppData();
  const blue = useDarkColor("blue");
  const [kind, setKind] = useState<Kind>("all");
  const [byType, setByType] = useState(false);
  const [menuWalletId, setMenuWalletId] = useState<string | null>(null);

  const total = netWorth(data);
  const liquid = liquidTotal(data);
  const gold = goldTotal(data);
  const grams = totalGoldGrams(data);
  const price = latestGoldPrice(data);

  const rows = useMemo(
    () =>
      data.wallets.map((w) => {
        const series = walletBalanceSeries(data, w, 30);
        const value = walletBalance(data, w);
        const start = series[0] ?? value;
        return { wallet: w, value, series, change: value - start, start };
      }),
    [data]
  );

  const slices = useMemo(() => {
    if (byType) {
      return [
        { label: "Likuid", value: Math.max(liquid, 0) },
        { label: "Emas", value: Math.max(gold, 0) },
      ]
        .filter((s) => s.value > 0)
        .map((s, i) => ({ ...s, color: shadeOf(blue, i * 2) }));
    }
    return rows
      .filter((r) => isIncludedInTotal(r.wallet) && r.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((r, i) => ({ label: r.wallet.name, value: r.value, color: shadeOf(blue, i) }));
  }, [byType, rows, liquid, gold, blue]);
  const sliceBase = slices.reduce((s, x) => s + x.value, 0);
  const excluded = data.wallets.filter((w) => !isIncludedInTotal(w));

  const kindsPresent = KINDS.filter((k) => k.key === "all" || data.wallets.some((w) => kindOf(w) === k.key));
  const activeKind = kindsPresent.some((k) => k.key === kind) ? kind : "all";
  const visibleRows = rows.filter((r) => activeKind === "all" || kindOf(r.wallet) === activeKind);

  const header = (
    <View className="mb-2 flex-row items-center justify-between">
      <Text className="font-sans-semibold text-[20px] text-saldio-ink dark:text-saldio-dark-ink">Aset</Text>
      <Pressable
        hitSlop={10}
        accessibilityLabel="Tambah dompet"
        onPress={() => navigation.navigate("Beranda", { screen: "AddWallet" })}
        className="active:opacity-60"
      >
        <Ionicons name="add" size={26} color={blue} />
      </Pressable>
    </View>
  );

  if (data.wallets.length === 0) {
    return (
      <Screen surface header={header}>
        <View className="mt-6">
          <EmptyState
            icon="pie-chart"
            title="Belum ada aset"
            description="Tambahkan dompet untuk melihat komposisi dan tren kekayaanmu."
            actionLabel="Tambah Dompet"
            onAction={() => navigation.navigate("Beranda", { screen: "AddWallet" })}
          />
        </View>
      </Screen>
    );
  }

  const subtitle = (w: Wallet): string => {
    const outside = isIncludedInTotal(w) ? "" : " · di luar total";
    if (w.type === "gold") {
      const g = `${formatGrams(goldGrams(data, w), false)} g`;
      return (price ? `${g} · ${formatRupiah(price.pricePerGram).replace("Rp", "")}/g` : `${g} · harga belum diatur`) + outside;
    }
    if (kindOf(w) === "cash") return "Manual" + outside;
    return (WALLET_TEMPLATES.find((t) => t.key === w.template)?.label ?? "Bank") + outside;
  };

  const changeText = (change: number, start: number) => {
    if (Math.round(change) === 0) return "0 (0%)";
    const sign = change > 0 ? "+" : "−";
    const pct = start > 0 ? ` (${sign}${String(Math.abs(Math.round((change / start) * 1000) / 10)).replace(".", ",")}%)` : "";
    return `${sign}${formatCompactRupiah(Math.abs(change))}${pct}`;
  };

  const menuIndex = data.wallets.findIndex((w) => w.id === menuWalletId);
  const move = (direction: "up" | "down") => {
    moveWallet(data.wallets[menuIndex].id, direction);
    setMenuWalletId(null);
  };

  return (
    <Screen surface header={header}>
      {/* Total */}
      <Text className="mt-1 font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">
        Total aset · {data.wallets.length} dompet
      </Text>
      <Text
        style={TABULAR}
        className="mt-1 font-sans-semibold text-[30px] leading-[38px] tracking-tight text-saldio-ink dark:text-saldio-dark-ink"
      >
        {formatRupiah(total)}
      </Text>
      <View className="mt-3.5 flex-row justify-between">
        <View>
          <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Likuid</Text>
          <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">
            {formatRupiah(liquid).replace("Rp", "")}
          </Text>
        </View>
        <View className="items-end">
          <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">
            Emas · {formatGrams(grams, false)} g
          </Text>
          <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">
            {formatRupiah(gold).replace("Rp", "")}
          </Text>
        </View>
      </View>

      <Band className="mt-4" />
      <NetWorthTrendCard data={data} />

      <Band className="mt-4" />
      <SectionHeader
        title="Komposisi"
        action={byType ? "Per dompet" : "Per jenis"}
        onAction={() => setByType((v) => !v)}
      />
      <View className="flex-row items-center gap-5 pb-4 pt-2">
        <DonutChart
          slices={slices}
          size={128}
          strokeWidth={16}
          centerTop={String(slices.length)}
          centerBottom={byType ? "jenis" : "dompet"}
        />
        <View className="flex-1">
          {slices.map((s) => (
            <View key={s.label} className="h-[26px] flex-row items-center gap-2">
              <View className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
              <Text className="flex-1 font-sans text-[13.5px] text-saldio-soft dark:text-saldio-dark-soft" numberOfLines={1}>
                {s.label}
              </Text>
              <Text style={TABULAR} className="font-sans-semibold text-[13.5px] text-saldio-ink dark:text-saldio-dark-ink">
                {percent(s.value, sliceBase)}
              </Text>
            </View>
          ))}
          {!byType && excluded.length > 0 ? (
            <Text className="mt-1 font-sans text-[12px] text-saldio-muted dark:text-saldio-dark-muted" numberOfLines={2}>
              Di luar total: {excluded.map((w) => w.name).join(", ")}
            </Text>
          ) : null}
        </View>
      </View>

      <Band />
      <SectionHeader title="Dompet" />
      {kindsPresent.length > 2 ? (
        <View className="flex-row flex-wrap gap-2 pb-3 pt-1">
          {kindsPresent.map((k) => (
            <FilterChip key={k.key} label={k.label} active={activeKind === k.key} onPress={() => setKind(k.key)} />
          ))}
        </View>
      ) : null}
      <ListGroup flush className="border-t border-saldio-border dark:border-saldio-dark-border">
        {visibleRows.map(({ wallet: w, value, series, change, start }) => (
          <Pressable
            key={w.id}
            onPress={() => navigation.navigate("Beranda", { screen: "WalletDetail", params: { walletId: w.id } })}
            onLongPress={() => {
              hapticLongPress();
              setMenuWalletId(w.id);
            }}
            accessibilityHint="Ketuk untuk detail, tekan lama untuk ubah urutan"
            className="min-h-[66px] flex-row items-center gap-3 px-5 py-2.5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
          >
            <WalletBadge name={w.name} template={w.template} type={w.type} size={38} />
            <View className="flex-1">
              <Text className="font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink" numberOfLines={1}>
                {w.name}
              </Text>
              <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted" numberOfLines={1}>
                {subtitle(w)}
              </Text>
            </View>
            <Sparkline values={series} />
            <View className="items-end">
              <Text style={TABULAR} className="font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                {formatRupiah(value).replace("Rp", "")}
              </Text>
              <Text
                style={TABULAR}
                className={`mt-0.5 font-sans text-[12.5px] ${
                  Math.round(change) > 0
                    ? "text-saldio-green dark:text-saldio-dark-green"
                    : Math.round(change) < 0
                    ? "text-saldio-red dark:text-saldio-dark-red"
                    : "text-saldio-muted dark:text-saldio-dark-muted"
                }`}
              >
                {changeText(change, start)}
              </Text>
            </View>
          </Pressable>
        ))}
      </ListGroup>
      <Text className="mt-3 font-sans text-[12px] text-saldio-muted dark:text-saldio-dark-muted">
        Grafik & perubahan: 30 hari terakhir · tekan lama untuk ubah urutan
      </Text>

      <ActionMenu
        visible={menuWalletId !== null}
        onClose={() => setMenuWalletId(null)}
        items={
          menuIndex < 0
            ? []
            : [
                ...(menuIndex > 0 ? [{ label: "Pindah ke atas", icon: "arrow-up", onPress: () => move("up") }] : []),
                ...(menuIndex < data.wallets.length - 1
                  ? [{ label: "Pindah ke bawah", icon: "arrow-down", onPress: () => move("down") }]
                  : []),
                {
                  label: "Edit dompet",
                  icon: "pencil",
                  onPress: () => {
                    const id = data.wallets[menuIndex].id;
                    setMenuWalletId(null);
                    navigation.navigate("Beranda", { screen: "EditWallet", params: { walletId: id } });
                  },
                },
              ]
        }
      />
    </Screen>
  );
}
