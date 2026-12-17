import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, type CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { CollapsingHeaderScreen } from "../components/CollapsingHeaderScreen";
import { ListGroup } from "../components/ListGroup";
import { WalletBadge } from "../components/WalletBadge";
import { EmptyState } from "../components/EmptyState";
import { ActionMenu } from "../components/ActionMenu";
import { TxListRow } from "../components/TxListRow";
import { useConfirm } from "../components/ConfirmModal";
import { categoryLabel } from "../lib/categories";
import { toISODate } from "../lib/format";
import { formatGrams, formatRupiah } from "../lib/format";
import {
  goldGrams,
  goldTotal,
  latestGoldPrice,
  liquidTotal,
  netWorth,
  walletBalance,
} from "../lib/balances";
import { WALLET_TEMPLATES, badgeForWallet, walletSupportsPdfImport } from "../lib/templates";
import type { Wallet } from "../lib/types";
import { useAppData } from "../state/AppDataContext";
import { useAuth } from "../state/AuthContext";
import { CARD_SHADOW } from "../lib/ui";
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

function walletSubtitle(wallet: Wallet): string {
  const label = WALLET_TEMPLATES.find((t) => t.key === wallet.template)?.label ?? wallet.template;
  if (wallet.type === "cash" || wallet.template === "custom") return `${label} · manual`;
  return `${label} · ${walletSupportsPdfImport(wallet) ? "impor PDF" : "manual"}`;
}

const GRADIENT_LIGHT = ["#1E2A78", "#3D51E0"] as const;
const GRADIENT_DARK = ["#131B54", "#2A3BAA"] as const;

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { data, moveWallet, authError, deleteTransaction } = useAppData();
  const confirm = useConfirm();
  const { profile } = useAuth();
  const [hidden, setHidden] = useState(false);
  const [walletMenuId, setWalletMenuId] = useState<string | null>(null);
  const { isDark } = useTheme();

  const total = netWorth(data);

  // Ringkasan bulan berjalan + beberapa transaksi terakhir, supaya kondisi
  // bulan ini terlihat tanpa pindah ke tab Riwayat.
  const month = toISODate(new Date()).slice(0, 7);
  const monthSummary = useMemo(() => {
    let inn = 0;
    let out = 0;
    const spentByCat = new Map<string, number>();
    for (const t of data.transactions) {
      if (!t.date.startsWith(month)) continue;
      if (t.type === "income") inn += t.amount ?? 0;
      else if (t.type === "expense") {
        out += t.amount ?? 0;
        const key = t.category || "Lainnya";
        spentByCat.set(key, (spentByCat.get(key) ?? 0) + (t.amount ?? 0));
      }
    }
    const budgets = data.categoryBudgets ?? [];
    const budgetLimit = budgets.reduce((sum, b) => sum + b.limit, 0);
    const budgetSpent = budgets.reduce((sum, b) => sum + (spentByCat.get(b.categoryKey) ?? 0), 0);
    return { inn, out, budgetLimit, budgetLeft: budgetLimit - budgetSpent };
  }, [data.transactions, data.categoryBudgets, month]);

  const recent = useMemo(
    () =>
      data.transactions
        .map((t, i) => ({ t, i }))
        .sort((a, b) => (a.t.date === b.t.date ? b.i - a.i : a.t.date < b.t.date ? 1 : -1))
        .slice(0, 4)
        .map((x) => x.t),
    [data.transactions]
  );
  const liquid = liquidTotal(data);
  const gold = goldTotal(data);
  const price = latestGoldPrice(data);
  const mask = (s: string) => (hidden ? "Rp••••••••" : s);

  return (
    <View className="flex-1">
      <CollapsingHeaderScreen
        title={
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text className="font-sans text-sm text-saldio-soft dark:text-saldio-dark-soft">{greeting()}</Text>
              <Text className="mt-0.5 font-sans-bold text-xl text-saldio-ink dark:text-saldio-dark-ink">
                {profile?.name ?? "Pengguna"}
              </Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate("Profil")}
              className="h-11 w-11 items-center justify-center rounded-full bg-saldio-blue active:opacity-80"
            >
              <Ionicons name="person" size={20} color="#5B6FE8" />
              {authError ? (
                <View
                  className="absolute right-0 top-0 h-3.5 w-3.5 items-center justify-center rounded-full bg-saldio-red"
                  style={{ borderWidth: 1.5, borderColor: "white" }}
                >
                  <Ionicons name="alert" size={8} color="white" />
                </View>
              ) : null}
            </Pressable>
          </View>
        }
        heroColors={isDark ? GRADIENT_DARK : GRADIENT_LIGHT}
        // Tombol + melayang setinggi ±72px dari bawah: beri ruang agar baris terakhir tetap terlihat.
        bottomInset={88}
        heroTop={
          <>
            <View className="flex-row items-center justify-between">
              <Text className="font-sans text-sm text-white/75">Total Saldo</Text>
              <Pressable onPress={() => setHidden((v) => !v)} hitSlop={8}>
                <Ionicons name={hidden ? "eye-off" : "eye"} size={18} color="rgba(255,255,255,0.8)" />
              </Pressable>
            </View>
            <Text className="mt-2 font-mono-bold text-xl text-white">{mask(formatRupiah(total))}</Text>
          </>
        }
        heroBottom={
          <View className="mt-4 flex-row gap-3">
            <View className="flex-1 rounded-2xl bg-white/15 px-4 py-3.5">
              <Text className="font-sans text-xs text-white/75">Aset Likuid</Text>
              <Text className="mt-1 font-mono-semibold text-sm text-white">{mask(formatRupiah(liquid))}</Text>
            </View>
            <View className="flex-1 rounded-2xl bg-white/15 px-4 py-3.5">
              <Text className="font-sans text-xs text-white/75">🪙 Emas</Text>
              <Text className="mt-1 font-mono-semibold text-sm text-white">{mask(formatRupiah(gold))}</Text>
            </View>
          </View>
        }
      >

        {/* Daftar dompet */}
        <View className="mb-3.5 mt-2 flex-row items-end justify-between">
          <Text className="font-sans-bold text-lg text-saldio-ink dark:text-saldio-dark-ink">Dompet</Text>
          <Pressable
            hitSlop={8}
            accessibilityLabel="Tambah dompet"
            onPress={() => navigation.navigate("AddWallet")}
            className="flex-row items-center gap-1 active:opacity-70"
          >
            <Ionicons name="add" size={16} color="#3D51E0" />
            <Text className="font-sans-semibold text-sm text-saldio-blue">Tambah</Text>
          </Pressable>
        </View>

        {data.wallets.length === 0 ? (
          <EmptyState
            icon="wallet"
            iconColor="#5B6FE8"
            iconBackground="#EAEFFB"
            title="Belum ada dompet"
            description="Buat dompet pertamamu — rekening bank, uang tunai, atau tabungan emas."
            actionLabel="Tambah Dompet"
            onAction={() => navigation.navigate("AddWallet")}
          />
        ) : (
          <ListGroup inset={64} style={CARD_SHADOW}>
            {data.wallets.map((w, idx) => {
              const isGold = w.type === "gold";
              return (
                <View key={w.id}>
                  <Pressable
                    onPress={() => navigation.navigate("WalletDetail", { walletId: w.id })}
                    onLongPress={() => setWalletMenuId(w.id)}
                    className="flex-row items-center gap-3 px-4 py-3 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
                  >
                    <WalletBadge name={w.name} template={w.template} type={w.type} size={40} />
                    <View className="flex-1">
                      <Text className="font-sans-semibold text-sm text-saldio-ink dark:text-saldio-dark-ink">{w.name}</Text>
                      <Text className="mt-0.5 font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">
                        {isGold
                          ? price
                            ? `${formatGrams(goldGrams(data, w), false)} gram · ${formatRupiah(price.pricePerGram)}/g`
                            : `${formatGrams(goldGrams(data, w), false)} gram · harga belum diatur`
                          : walletSubtitle(w)}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="font-mono-semibold text-sm text-saldio-ink dark:text-saldio-dark-ink">
                        {mask(formatRupiah(walletBalance(data, w)))}
                      </Text>
                      {isGold ? (
                        <Text className="mt-0.5 font-sans text-[10px] text-saldio-gold-ink dark:text-saldio-dark-gold-ink">
                          ≈ nilai saat ini
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                  <ActionMenu
                    visible={walletMenuId === w.id}
                    onClose={() => setWalletMenuId(null)}
                    items={[
                      ...(idx > 0
                        ? [
                            {
                              label: "Pindah ke atas",
                              icon: "arrow-up",
                              onPress: () => {
                                moveWallet(w.id, "up");
                                setWalletMenuId(null);
                              },
                            },
                          ]
                        : []),
                      ...(idx < data.wallets.length - 1
                        ? [
                            {
                              label: "Pindah ke bawah",
                              icon: "arrow-down",
                              onPress: () => {
                                moveWallet(w.id, "down");
                                setWalletMenuId(null);
                              },
                            },
                          ]
                        : []),
                    ]}
                  />
                </View>
              );
            })}
          </ListGroup>
        )}

        {data.wallets.length > 0 ? (
          <>
            {/* Bulan ini */}
            <Text className="mb-2.5 mt-6 font-sans-bold text-lg text-saldio-ink dark:text-saldio-dark-ink">Bulan ini</Text>
            <View style={CARD_SHADOW} className="flex-row rounded-2xl bg-white dark:bg-saldio-dark-card px-4 py-3">
              <View className="flex-1">
                <Text className="font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">Masuk</Text>
                <Text className="mt-0.5 font-mono-semibold text-sm text-saldio-green dark:text-saldio-dark-green">
                  {mask(formatRupiah(monthSummary.inn))}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">Keluar</Text>
                <Text className="mt-0.5 font-mono-semibold text-sm text-saldio-red dark:text-saldio-dark-red">
                  {mask(formatRupiah(monthSummary.out))}
                </Text>
              </View>
              {monthSummary.budgetLimit > 0 ? (
                <Pressable
                  className="flex-1 active:opacity-70"
                  onPress={() => navigation.navigate("Budget")}
                  accessibilityLabel="Buka budget kategori"
                >
                  <Text className="font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">Sisa budget</Text>
                  <Text
                    className={`mt-0.5 font-mono-semibold text-sm ${
                      monthSummary.budgetLeft < 0
                        ? "text-saldio-red dark:text-saldio-dark-red"
                        : "text-saldio-ink dark:text-saldio-dark-ink"
                    }`}
                  >
                    {mask(formatRupiah(monthSummary.budgetLeft))}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Transaksi terakhir */}
            {recent.length > 0 ? (
              <>
                <View className="mb-2.5 mt-6 flex-row items-end justify-between">
                  <Text className="font-sans-bold text-lg text-saldio-ink dark:text-saldio-dark-ink">Transaksi terakhir</Text>
                  <Pressable hitSlop={8} onPress={() => navigation.navigate("Riwayat")} className="active:opacity-70">
                    <Text className="font-sans-semibold text-sm text-saldio-blue">Lihat semua</Text>
                  </Pressable>
                </View>
                <ListGroup inset={51} style={CARD_SHADOW}>
                  {recent.map((t) => {
                    const w = data.wallets.find((x) => x.id === t.walletId);
                    const badge = w ? badgeForWallet(w.name, w.template, isDark) : null;
                    return (
                      <TxListRow
                        key={t.id}
                        tx={t}
                        walletTag={w?.name}
                        walletTagColor={w?.type === "gold" ? "#B08415" : badge?.color}
                        hideAmount={hidden}
                        onEdit={() => navigation.navigate("AddTransaction", { walletId: t.walletId, transactionId: t.id })}
                        onDelete={() =>
                          confirm({
                            title: "Hapus transaksi?",
                            message: `"${t.note || categoryLabel(t.category, data.customCategories)}" akan dihapus permanen.`,
                            confirmLabel: "Hapus",
                            onConfirm: () => deleteTransaction(t.id),
                          })
                        }
                      />
                    );
                  })}
                </ListGroup>
              </>
            ) : null}
          </>
        ) : null}
      </CollapsingHeaderScreen>

      {/* FAB catat transaksi — aksi paling sering; dompet dipilih di form */}
      {data.wallets.length > 0 ? (
        <Pressable
          accessibilityLabel="Catat transaksi"
          onPress={() => navigation.navigate("AddTransaction", {})}
          className="absolute bottom-6 right-5 h-[52px] w-[52px] items-center justify-center rounded-full bg-saldio-blue shadow-lg active:opacity-85"
        >
          <Ionicons name="add" size={26} color="white" />
        </Pressable>
      ) : null}
    </View>
  );
}
