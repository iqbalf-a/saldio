import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen, ScreenHeader } from "../components/Screen";
import { ActionMenu } from "../components/ActionMenu";
import { ListGroup } from "../components/ListGroup";
import { useDarkColor } from "../lib/darkColors";
import { TABULAR } from "../components/Section";
import { TxListRow } from "../components/TxListRow";
import { useDeleteWithUndo } from "../state/useDeleteWithUndo";
import { WalletBadge } from "../components/WalletBadge";
import { MonthPicker } from "../components/MonthPicker";
import { EmptyState } from "../components/EmptyState";
import { DraggableSheet } from "../components/DraggableSheet";
import { formatDayLabel, formatRupiah, formatSignedRupiah } from "../lib/format";
import { groupByDay, walletBalance } from "../lib/balances";
import { availableMonths, walletFeed } from "../lib/walletFeed";
import { walletSupportsPdfImport } from "../lib/templates";
import { useConfirm } from "../components/ConfirmModal";
import { useAppData } from "../state/AppDataContext";
import type { HomeScreenProps } from "../navigation/types";
import { GoldWalletView } from "./GoldWalletView";

function ActionButton({
  icon,
  label,
  onPress,
  primary,
  disabled,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`items-center ${disabled ? "opacity-40" : "active:opacity-75"}`}
      style={{ width: 76 }}
    >
      <View
        className={`h-12 w-12 items-center justify-center rounded-full ${
          primary ? "bg-saldio-blue dark:bg-saldio-dark-blue" : "bg-saldio-bg dark:bg-saldio-dark-bg"
        }`}
      >
        <Ionicons name={icon as never} size={20} color={primary ? "white" : "#2F45C8"} />
      </View>
      <Text className="mt-1.5 font-sans-medium text-xs text-saldio-soft dark:text-saldio-dark-soft">{label}</Text>
    </Pressable>
  );
}

/** Tinggi default konten atas (kartu saldo + aksi) sebelum ter-ukur oleh onLayout. */
const DEFAULT_COLLAPSED_TOP = 260;

export function WalletDetailScreen({ route, navigation }: HomeScreenProps<"WalletDetail">) {
  const { data, deleteWallet } = useAppData();
  const deleteWithUndo = useDeleteWithUndo();
  const soft = useDarkColor("soft");
  const confirm = useConfirm();
  const wallet = data.wallets.find((w) => w.id === route.params.walletId);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsedTop, setCollapsedTop] = useState(DEFAULT_COLLAPSED_TOP);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const feed = useMemo(
    () => (wallet ? walletFeed(data, wallet.id) : []),
    [data, wallet]
  );
  const months = useMemo(() => availableMonths(feed), [feed]);
  const [month, setMonth] = useState(months[0]);

  if (!wallet) {
    // Dompet baru saja dihapus — kembali.
    navigation.goBack();
    return null;
  }
  if (wallet.type === "gold") {
    return <GoldWalletView wallet={wallet} />;
  }

  const activeMonth = months.includes(month) ? month : months[0];
  const canImportPdf = walletSupportsPdfImport(wallet);
  const balance = walletBalance(data, wallet);
  let inflow = 0;
  let outflow = 0;
  for (const t of feed) {
    if (t.date.startsWith(activeMonth)) {
      if (t.type === "income") inflow += t.amount ?? 0;
      else if (t.type === "expense") outflow += t.amount ?? 0;
    }
  }
  const monthFeed = feed.filter((t) => t.date.startsWith(activeMonth));
  const groups = groupByDay(monthFeed);
  const hasAny = feed.length > 0;

  const onDelete = () =>
    confirm({
      title: "Hapus dompet?",
      message: `"${wallet.name}" beserta seluruh transaksinya akan dihapus. Tindakan ini tidak bisa dibatalkan.`,
      confirmLabel: "Hapus",
      onConfirm: () => {
        deleteWallet(wallet.id);
        navigation.goBack();
      },
    });

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const visibleIds = monthFeed.map((t) => t.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
    setSelectedIds(allSelected ? new Set() : new Set(visibleIds));
  };

  const onBulkDelete = () => {
    const count = selectedIds.size;
    if (count === 0) return;
    confirm({
      title: `Hapus ${count} transaksi?`,
      message: "Transaksi yang dipilih akan dihapus. Cocok untuk membersihkan hasil impor PDF yang salah — masih bisa diurungkan sesaat setelahnya.",
      confirmLabel: "Hapus",
      onConfirm: () => {
        deleteWithUndo([...selectedIds]);
        exitSelectMode();
      },
    });
  };

  return (
    <Screen surface scroll={false} padded={false}>
      <View className="px-5">
        {selectMode ? (
          <ScreenHeader
            onBack={exitSelectMode}
            title={`${selectedIds.size} dipilih`}
            right={
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={toggleSelectAll}
                  hitSlop={8}
                  accessibilityLabel="Pilih semua"
                  className="h-9 w-9 items-center justify-center rounded-xl bg-saldio-bg dark:bg-saldio-dark-bg active:opacity-70"
                >
                  <Ionicons name="checkmark-done" size={18} color="#2F45C8" />
                </Pressable>
                <Pressable
                  onPress={onBulkDelete}
                  disabled={selectedIds.size === 0}
                  hitSlop={8}
                  accessibilityLabel="Hapus yang dipilih"
                  className={`h-9 w-9 items-center justify-center rounded-xl active:opacity-70 ${
                    selectedIds.size === 0
                      ? "bg-saldio-bg dark:bg-saldio-dark-bg opacity-40"
                      : "bg-saldio-red-bg dark:bg-saldio-dark-red-bg"
                  }`}
                >
                  <Ionicons name="trash" size={18} color="#D23B2F" />
                </Pressable>
              </View>
            }
          />
        ) : (
          <>
            <ScreenHeader
              leading={<WalletBadge name={wallet.name} template={wallet.template} type={wallet.type} size={36} />}
              title={wallet.name}
              right={
                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() => setMenuOpen(true)}
                    hitSlop={10}
                    accessibilityLabel="Menu dompet"
                    className="h-9 w-9 items-center justify-center active:opacity-60"
                  >
                    <Ionicons name="ellipsis-horizontal" size={22} color={soft} />
                  </Pressable>
                </View>
              }
            />

            <ActionMenu
              visible={menuOpen}
              onClose={() => setMenuOpen(false)}
              items={[
                  ...(monthFeed.length > 0
                    ? [
                        {
                          label: "Pilih beberapa transaksi",
                          icon: "checkbox-outline",
                          onPress: () => {
                            setMenuOpen(false);
                            setSelectMode(true);
                          },
                        },
                      ]
                    : []),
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
          </>
        )}
      </View>

      {/* Konten atas (kartu saldo + aksi) — tingginya diukur untuk posisi
          tertutup sheet Riwayat di bawah, supaya sheet pas di bawahnya. */}
      <View className="flex-1">
        <View
          className="px-5"
          onLayout={(e) => setCollapsedTop(e.nativeEvent.layout.height)}
        >
          {/* Saldo */}
          <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Saldo saat ini</Text>
          <Text
            style={TABULAR}
            className="mt-1 font-sans-semibold text-[28px] leading-[36px] tracking-tight text-saldio-ink dark:text-saldio-dark-ink"
          >
            {formatRupiah(balance)}
          </Text>
          {hasAny ? (
            <View className="mt-3 flex-row justify-between">
              <View>
                <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">Pemasukan</Text>
                <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[15px] text-saldio-green dark:text-saldio-dark-green">
                  +{formatRupiah(inflow).replace("Rp", "")}
                </Text>
              </View>
              <View className="items-end">
                <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">Pengeluaran</Text>
                <Text style={TABULAR} className="mt-0.5 font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                  −{formatRupiah(outflow).replace("Rp", "")}
                </Text>
              </View>
            </View>
          ) : (
            <Text className="mt-2 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
              Dompet baru dibuat · belum ada transaksi
            </Text>
          )}

          {/* Aksi */}
          <View className="mt-5 flex-row justify-start gap-2">
            <ActionButton
              icon="add"
              label="Transaksi"
              primary
              onPress={() => navigation.navigate("AddTransaction", { walletId: wallet.id })}
            />
            {canImportPdf ? (
              <ActionButton
                icon="document-text"
                label="Impor PDF"
                onPress={() => navigation.navigate("ImportPdf", { walletId: wallet.id })}
              />
            ) : null}
          </View>
          <View className="h-6" />
        </View>

        {/* Riwayat — sheet bisa diseret ke atas untuk memenuhi layar */}
        <DraggableSheet collapsedTop={collapsedTop}>
          <View className="mb-2 mt-1 flex-row items-center justify-between px-4">
            <Text className="font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">Riwayat</Text>
            <MonthPicker value={activeMonth} options={months} onChange={setMonth} />
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 24, paddingHorizontal: 16 }}
            showsVerticalScrollIndicator={false}
          >
          {!hasAny ? (
            <EmptyState
          icon="receipt"
          title="Belum ada transaksi"
          description={
            canImportPdf
              ? "Catat transaksi pertamamu secara manual, atau impor mutasi PDF dari aplikasi bankmu."
              : "Catat transaksi pertamamu secara manual."
          }
          actionLabel="Tambah Transaksi"
          onAction={() => navigation.navigate("AddTransaction", { walletId: wallet.id })}
          secondaryLabel={canImportPdf ? "Impor Mutasi PDF" : undefined}
          onSecondary={
            canImportPdf
              ? () => navigation.navigate("ImportPdf", { walletId: wallet.id })
              : undefined
          }
        />
      ) : groups.length === 0 ? (
        <View className="items-center py-10">
          <Text className="font-sans text-sm text-saldio-muted dark:text-saldio-dark-muted">
            Tidak ada transaksi di bulan ini.
          </Text>
        </View>
      ) : (
        <View>
          {groups.map((g) => (
            <View key={g.date}>
              <View className="-mx-4 flex-row items-center justify-between bg-saldio-bg px-5 pb-2 pt-3 dark:bg-saldio-dark-bg">
                <Text className="font-sans-semibold text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                  {formatDayLabel(g.date)}
                </Text>
                <Text
                  style={TABULAR}
                  className={`font-sans-semibold text-[13px] ${
                    g.subtotal > 0 ? "text-saldio-green dark:text-saldio-dark-green" : "text-saldio-muted dark:text-saldio-dark-muted"
                  }`}
                >
                  {formatSignedRupiah(g.subtotal).replace("Rp", "").replace("-", "−")}
                </Text>
              </View>
              <ListGroup inset={67} className="-mx-4">
                {g.items.map((t) => (
                  <TxListRow
                    key={t.id}
                    tx={t}
                    selectMode={selectMode}
                    selected={selectedIds.has(t.id)}
                    onToggleSelect={() => toggleSelect(t.id)}
                    onEdit={() => navigation.navigate("AddTransaction", { walletId: wallet.id, transactionId: t.id })}
                    extraMenuItems={[
                      {
                        label: "Pilih beberapa",
                        icon: "checkbox-outline",
                        onPress: () => {
                          setSelectMode(true);
                          toggleSelect(t.id);
                        },
                      },
                    ]}
                    onDelete={() => deleteWithUndo([t.id])}
                  />
                ))}
              </ListGroup>
            </View>
          ))}
        </View>
      )}
          </ScrollView>
        </DraggableSheet>
      </View>
    </Screen>
  );
}
