import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Screen, ScreenHeader } from "../components/Screen";
import { TABULAR } from "../components/Section";
import { ActionMenu } from "../components/ActionMenu";
import { WalletBadge } from "../components/WalletBadge";
import { EmptyState } from "../components/EmptyState";
import { ListGroup } from "../components/ListGroup";
import { TrendLine } from "../components/charts/TrendLine";
import {
  formatGrams,
  formatMediumDate,
  formatRupiah,
  formatSignedGrams,
  formatSignedRupiah,
  parseISODate,
} from "../lib/format";
import { goldGrams, goldValue, latestGoldPrice } from "../lib/balances";
import { useConfirm } from "../components/ConfirmModal";
import type { Wallet } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import type { HomeStackParamList } from "../navigation/types";
import { useTheme } from "../components/ThemeProvider";
import { useDarkColor } from "../lib/darkColors";

type Nav = NativeStackNavigationProp<HomeStackParamList>;
type TxFilter = "Semua" | "Beli" | "Jual";

export function GoldWalletView({ wallet }: { wallet: Wallet }) {
  const navigation = useNavigation<Nav>();
  const { data, deleteWallet, deleteGoldPrice } = useAppData();
  const confirm = useConfirm();
  const [filter, setFilter] = useState<TxFilter>("Semua");
  const [menuOpen, setMenuOpen] = useState(false);
  const [priceMenuDate, setPriceMenuDate] = useState<string | null>(null);
  const { isDark } = useTheme();
  const soft = useDarkColor("soft");
  const blue = useDarkColor("blue");
  const green = useDarkColor("green");
  const red = useDarkColor("red");

  const grams = goldGrams(data, wallet);
  const value = goldValue(data, wallet);
  const price = latestGoldPrice(data);

  const priceLog = useMemo(
    () => [...data.goldPriceLog].sort((a, b) => b.date.localeCompare(a.date)),
    [data.goldPriceLog]
  );

  // Perubahan 30 hari: harga terbaru vs entri terdekat ≥30 hari sebelumnya.
  const change30 = useMemo(() => {
    if (priceLog.length < 2) return null;
    const latest = priceLog[0];
    const latestDate = parseISODate(latest.date);
    latestDate.setDate(latestDate.getDate() - 30);
    const cutoff = latestDate.toISOString().split("T")[0];
    const base =
      [...priceLog].reverse().find((p) => p.date <= cutoff) ??
      priceLog[priceLog.length - 1];
    if (base.pricePerGram === 0) return null;
    const pct = ((latest.pricePerGram - base.pricePerGram) / base.pricePerGram) * 100;
    return Math.round(pct * 10) / 10;
  }, [priceLog]);

  const goldTxs = useMemo(
    () =>
      data.transactions
        .filter((t) => t.walletId === wallet.id && (t.type === "buy_gold" || t.type === "sell_gold"))
        .filter((t) => {
          if (filter === "Beli") return t.type === "buy_gold";
          if (filter === "Jual") return t.type === "sell_gold";
          return true;
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.transactions, wallet.id, filter]
  );

  const onDelete = () =>
    confirm({
      title: "Hapus dompet?",
      message: `"${wallet.name}" beserta seluruh catatan emasnya akan dihapus. Tindakan ini tidak bisa dibatalkan.`,
      confirmLabel: "Hapus",
      onConfirm: () => {
        deleteWallet(wallet.id);
        navigation.goBack();
      },
    });

  const cycleFilter = () =>
    setFilter((f) => (f === "Semua" ? "Beli" : f === "Beli" ? "Jual" : "Semua"));

  return (
    <Screen surface scroll={false}>
      <ScreenHeader
        leading={<WalletBadge name={wallet.name} template={wallet.template} type="gold" size={36} />}
        title={wallet.name}
        right={
          <Pressable onPress={() => setMenuOpen(true)} hitSlop={8} className="active:opacity-70">
            <Ionicons name="ellipsis-horizontal" size={22} color={isDark ? "#B4B8BF" : "#5C616B"} />
          </Pressable>
        }
      />

      <ActionMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={[
          {
            label: "Edit Dompet",
            icon: "pencil",
            onPress: () => {
              setMenuOpen(false);
              navigation.navigate("EditWallet", { walletId: wallet.id });
            },
          },
          {
            label: "Hapus Dompet",
            icon: "trash",
            destructive: true,
            onPress: () => {
              setMenuOpen(false);
              onDelete();
            },
          },
        ]}
      />

      {/* Ringkasan emas */}
      <View className="flex-row items-start justify-between">
        <View>
          <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Total emas</Text>
          <Text style={TABULAR} className="mt-1 font-sans-semibold text-[28px] leading-[36px] text-saldio-ink dark:text-saldio-dark-ink">
            {formatGrams(grams, false)} <Text className="text-[18px] text-saldio-muted dark:text-saldio-dark-muted">g</Text>
          </Text>
        </View>
        <View className="items-end">
          <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Nilai saat ini</Text>
          <Text style={TABULAR} className="mt-1.5 font-sans-semibold text-[17px] text-saldio-ink dark:text-saldio-dark-ink">
            {price ? formatRupiah(value) : "—"}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => navigation.navigate("UpdateGoldPrice", { walletId: wallet.id })}
        accessibilityLabel={price ? "Perbarui harga emas" : "Atur harga emas"}
        className="mt-4 flex-row items-center justify-between rounded-xl border border-saldio-border px-4 py-3 active:opacity-70 dark:border-saldio-dark-border"
      >
        <View className="flex-1 pr-3">
          <Text className="font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
            {price ? `Harga per gram · ${formatMediumDate(price.date)}` : "Harga per gram"}
          </Text>
          <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">
            {price ? formatRupiah(price.pricePerGram) : "Belum diatur"}
          </Text>
        </View>
        <View className="rounded-full bg-saldio-sky px-3.5 py-1.5 dark:bg-saldio-dark-sky">
          <Text className="font-sans-semibold text-[13px] text-saldio-blue dark:text-saldio-dark-blue">
            {price ? "Perbarui" : "Atur"}
          </Text>
        </View>
      </Pressable>

      {!price ? (
        <Text className="mt-2 font-sans text-[13px] leading-[18px] text-saldio-muted dark:text-saldio-dark-muted">
          Masukkan harga per gram terbaru dari Pegadaian agar nilai emasmu bisa dihitung.
        </Text>
      ) : null}

      {/* Konten di bawah kartu emas di-scroll terpisah */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
      {/* Riwayat harga */}
      <View className="mt-2">
        <View className="flex-row items-center justify-between pb-1.5 pt-4">
          <Text className="font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">Riwayat harga</Text>
          {change30 !== null ? (
            <View className="flex-row items-center gap-1">
              <Ionicons
                name={change30 >= 0 ? "trending-up" : "trending-down"}
                size={14}
                color={change30 >= 0 ? green : red}
              />
              <Text
                style={TABULAR}
                className={`font-sans-medium text-[13px] ${
                  change30 >= 0 ? "text-saldio-green dark:text-saldio-dark-green" : "text-saldio-red dark:text-saldio-dark-red"
                }`}
              >
                {change30 >= 0 ? "+" : ""}
                {String(change30).replace(".", ",")}% / 30 hari
              </Text>
            </View>
          ) : null}
        </View>

        {priceLog.length === 0 ? (
          <View className="mt-2 items-center rounded-xl border border-dashed border-saldio-border px-6 py-8 dark:border-saldio-dark-border">
            <Text className="font-sans-semibold text-[14px] text-saldio-ink dark:text-saldio-dark-ink">
              Belum ada catatan harga
            </Text>
            <Text className="mt-1.5 text-center font-sans text-[13px] leading-[18px] text-saldio-muted dark:text-saldio-dark-muted">
              Setiap kali harga Pegadaian berubah, catat di sini — riwayatnya akan tampil sebagai
              grafik.
            </Text>
          </View>
        ) : (
          <>
            {priceLog.length > 1 ? (
              <View className="mt-3">
                <TrendLine
                  values={[...priceLog].reverse().map((p) => p.pricePerGram)}
                  color={blue}
                />
              </View>
            ) : null}
            <View className="mt-2">
              {priceLog.slice(0, 3).map((p, i) => {
                const prev = priceLog[i + 1];
                const delta = prev ? p.pricePerGram - prev.pricePerGram : null;
                return (
                  <Pressable
                    key={p.date}
                    onLongPress={() => setPriceMenuDate(p.date)}
                    className="flex-row items-center justify-between border-b border-saldio-border py-2.5 active:opacity-70 dark:border-saldio-dark-border"
                  >
                    <Text className="w-24 font-sans text-[13px] text-saldio-soft dark:text-saldio-dark-soft">
                      {formatMediumDate(p.date)}
                    </Text>
                    <Text style={TABULAR} className="flex-1 text-center font-sans-medium text-[14px] text-saldio-ink dark:text-saldio-dark-ink">
                      {formatRupiah(p.pricePerGram)}
                    </Text>
                    <Text
                      style={TABULAR}
                      className={`w-20 text-right font-sans-medium text-[13px] ${
                        delta === null
                          ? "text-saldio-muted dark:text-saldio-dark-muted"
                          : delta >= 0
                            ? "text-saldio-green dark:text-saldio-dark-green"
                            : "text-saldio-red dark:text-saldio-dark-red"
                      }`}
                    >
                      {delta === null ? "" : formatSignedRupiah(delta).replace("Rp", "")}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {priceMenuDate ? (
              <ActionMenu
                visible={!!priceMenuDate}
                onClose={() => setPriceMenuDate(null)}
                items={[
                  {
                    label: "Edit Harga",
                    icon: "pencil",
                    onPress: () => {
                      setPriceMenuDate(null);
                      navigation.navigate("UpdateGoldPrice", { walletId: wallet.id });
                    },
                  },
                  {
                    label: "Hapus Harga",
                    icon: "trash",
                    destructive: true,
                    onPress: () => {
                      setPriceMenuDate(null);
                      confirm({
                        title: "Hapus entri harga?",
                        message: `Harga ${formatMediumDate(priceMenuDate)} akan dihapus dari riwayat.`,
                        confirmLabel: "Hapus",
                        onConfirm: () => deleteGoldPrice(priceMenuDate),
                      });
                    },
                  },
                ]}
              />
            ) : null}
          </>
        )}
      </View>

      {/* Transaksi emas */}
      <View className="mt-4 flex-row items-center justify-between pb-1.5 pt-4">
        <Text className="font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">Transaksi emas</Text>
        <Pressable
          onPress={cycleFilter}
          accessibilityLabel={`Filter: ${filter}`}
          className="flex-row items-center gap-1 rounded-full border border-saldio-border px-3 py-1.5 active:opacity-70 dark:border-saldio-dark-border"
        >
          <Text className="font-sans-medium text-[13px] text-saldio-ink dark:text-saldio-dark-ink">{filter}</Text>
          <Ionicons name="chevron-down" size={13} color={soft} />
        </Pressable>
      </View>

      {goldTxs.length === 0 && filter === "Semua" ? (
        <EmptyState
          icon="server-outline"
          title="Belum ada emas"
          description={'Catat pembelian pertamamu dalam gram, misalnya "Beli 0,5 g".'}
          actionLabel="Catat Pembelian Emas"
          onAction={() => navigation.navigate("AddTransaction", { walletId: wallet.id })}
        />
      ) : (
        <ListGroup flush inset={70}>
          {goldTxs.length === 0 ? (
            <Text className="py-8 text-center font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">
              Tidak ada transaksi {filter.toLowerCase()}.
            </Text>
          ) : (
            goldTxs.map((t) => {
              const isBuy = t.type === "buy_gold";
              return (
                <View key={t.id} className="flex-row items-center gap-3.5 px-5 py-3">
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-saldio-bg dark:bg-saldio-dark-bg">
                    <Ionicons name={isBuy ? "add" : "remove"} size={18} color={soft} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink" numberOfLines={1}>
                      {t.note || (isBuy ? "Beli emas" : "Jual emas")}
                    </Text>
                    <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                      {formatMediumDate(t.date)}
                    </Text>
                  </View>
                  <Text
                    style={TABULAR}
                    className={`font-sans-medium text-[15px] ${
                      isBuy ? "text-saldio-green dark:text-saldio-dark-green" : "text-saldio-ink dark:text-saldio-dark-ink"
                    }`}
                  >
                    {formatSignedGrams(isBuy ? t.grams ?? 0 : -(t.grams ?? 0)).replace("-", "−")}
                  </Text>
                </View>
              );
            })
          )}
        </ListGroup>
      )}

      {/* Tombol tambah transaksi emas */}
      {goldTxs.length > 0 || filter !== "Semua" ? (
        <Pressable
          onPress={() => navigation.navigate("AddTransaction", { walletId: wallet.id })}
          className="mt-4 h-12 flex-row items-center justify-center gap-1.5 rounded-[10px] border border-saldio-border active:opacity-80 dark:border-saldio-dark-border"
        >
          <Ionicons name="add" size={18} color={blue} />
          <Text className="font-sans-semibold text-[15px] text-saldio-blue dark:text-saldio-dark-blue">Catat transaksi emas</Text>
        </Pressable>
      ) : null}
      </ScrollView>
    </Screen>
  );
}
