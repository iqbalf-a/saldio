import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Screen } from "../components/Screen";
import { useConfirm } from "../components/ConfirmModal";
import { useTheme } from "../components/ThemeProvider";
import { useAppData } from "../state/AppDataContext";
import { useAuth } from "../state/AuthContext";
import { useFullSignOut } from "../state/useFullSignOut";
import type { MainTabsParamList } from "../navigation/types";
import { isPinEnabled, clearPinVerification } from "../lib/pin";
import { PinModal } from "../components/PinLockScreen";

type Nav = BottomTabNavigationProp<MainTabsParamList>;

export function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const { profile, accessToken, isGuest } = useAuth();
  const { resetAll, lastSyncTimestamp, manualSync, syncError, authError } = useAppData();
  const fullSignOut = useFullSignOut();
  const { preference, setPreference } = useTheme();
  const confirm = useConfirm();
  const online = !!accessToken;
  const [syncing, setSyncing] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(false);
  // Tombol PIN disembunyikan sampai status termuat — mencegah "Aktifkan PIN"
  // menimpa PIN yang sudah ada sebelum AsyncStorage selesai dibaca
  const [pinLoaded, setPinLoaded] = useState(false);
  const [pinModal, setPinModal] = useState<"enable" | "change" | "disable">("enable");
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinOldValue, setPinOldValue] = useState("");

  useEffect(() => {
    isPinEnabled().then((v) => {
      setPinEnabled(v);
      setPinLoaded(true);
    });
  }, []);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    await manualSync();
    setSyncing(false);
  }, [manualSync]);

  /** Format timestamp ke "X detik/menit/jam lalu" dalam Bahasa Indonesia. */
  const formatSyncTime = (ts: number | null): string => {
    if (!ts) return "Belum pernah";
    const diff = Date.now() - ts;
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return `${sec} detik lalu`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min} menit lalu`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} jam lalu`;
    const day = Math.floor(hr / 24);
    return `${day} hari lalu`;
  };

  return (
    <Screen header={<Text className="mb-3 font-sans-bold text-xl text-saldio-ink dark:text-saldio-dark-ink">Profil</Text>}>

      <View className="flex-row items-center gap-4 rounded-2xl bg-white dark:bg-saldio-surface p-3.5">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-saldio-blue">
          <Text className="font-sans-bold text-base text-white">
            {(profile?.name ?? "P").slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="font-sans-bold text-base text-saldio-ink dark:text-saldio-dark-ink">{profile?.name}</Text>
          <Text className="mt-0.5 font-sans text-sm text-saldio-muted dark:text-saldio-dark-muted">
            {isGuest
              ? "Mode Tamu · data contoh"
              : profile?.email === "offline"
                ? "Tanpa akun Google"
                : profile?.email}
          </Text>
        </View>
      </View>

      {isGuest ? (
        <View className="mt-4 flex-row items-start gap-3 rounded-2xl bg-saldio-sky dark:bg-saldio-dark-sky p-4">
          <Ionicons name="eye" size={18} color="#3D51E0" />
          <Text className="flex-1 font-sans text-xs leading-4 text-saldio-blue dark:text-saldio-dark-blue">
            Kamu sedang menjelajah dengan data contoh. Keluar lalu masuk dengan Google untuk mulai
            mencatat keuanganmu sendiri — data contoh akan dibersihkan otomatis.
          </Text>
        </View>
      ) : null}

      <View className="mt-4 flex-row items-center gap-3 rounded-2xl bg-white dark:bg-saldio-surface p-4">
        <Ionicons
          name={online ? "cloud-done" : "cloud-offline"}
          size={20}
          color={online ? "#16A34A" : "#8A94A6"}
        />
        <View className="flex-1">
          <Text className="font-sans-semibold text-sm text-saldio-ink dark:text-saldio-dark-ink">
            {online ? "Tersambung ke Google Drive" : "Mode offline"}
          </Text>
          <Text className="mt-0.5 font-sans text-xs leading-4 text-saldio-muted dark:text-saldio-dark-muted">
            {online
              ? `Terakhir disinkron: ${formatSyncTime(lastSyncTimestamp)}`
              : "Data hanya tersimpan di perangkat ini. Masuk dengan Google untuk mencadangkan ke Drive."}
          </Text>
        </View>
        {online && (
          <Pressable
            onPress={handleSync}
            disabled={syncing}
            className="rounded-xl bg-saldio-sky dark:bg-saldio-dark-sky px-3 py-2 active:opacity-70"
          >
            {syncing ? (
              <ActivityIndicator size="small" color="#3D51E0" />
            ) : (
              <Ionicons name="sync" size={18} color="#3D51E0" />
            )}
          </Pressable>
        )}
      </View>

      {authError && (
        <View className="mt-3 gap-2 rounded-2xl bg-saldio-red-bg dark:bg-saldio-dark-red-bg p-3">
          <View className="flex-row items-start gap-2">
            <Ionicons name="alert-circle" size={16} color="#E23B3B" />
            <Text className="flex-1 font-sans text-xs leading-4 text-saldio-red dark:text-saldio-dark-red">
              Sesi Google-mu berakhir — sinkronisasi ke Drive berhenti sampai kamu masuk lagi. Perubahan tetap aman tersimpan di perangkat ini sementara waktu.
            </Text>
          </View>
          <Pressable
            onPress={fullSignOut}
            className="items-center rounded-xl bg-saldio-red dark:bg-saldio-dark-red py-2 active:opacity-80"
          >
            <Text className="font-sans-semibold text-xs text-white">Masuk Ulang</Text>
          </Pressable>
        </View>
      )}

      {syncError && !authError && (
        <View className="mt-3 flex-row items-start gap-2 rounded-2xl bg-saldio-red-bg dark:bg-saldio-dark-red-bg p-3">
          <Ionicons name="warning" size={16} color="#E23B3B" />
          <Text className="flex-1 font-sans text-xs leading-4 text-saldio-red dark:text-saldio-dark-red">{syncError}</Text>
        </View>
      )}

      {/* --- Tampilan / Theme --- */}
      <View className="mt-6">
        <Text className="mb-2 ml-1 font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">Tampilan</Text>
        <View className="flex-row gap-2">
          {([
            ["light", "Light", "sunny"],
            ["dark", "Dark", "moon"],
            ["system", "System", "phone-portrait"],
          ] as const).map(([mode, label, icon]) => (
            <Pressable
              key={mode}
              onPress={() => setPreference(mode)}
              className={`flex-1 flex-row items-center justify-center gap-2 rounded-2xl py-3 ${
                preference === mode
                  ? "bg-saldio-blue"
                  : "bg-saldio-sky dark:bg-saldio-dark-sky"
              }`}
            >
              <Ionicons
                name={icon as any}
                size={16}
                color={preference === mode ? "#FFFFFF" : "#3D51E0"}
              />
              <Text
                className={`font-sans-semibold text-xs ${
                  preference === mode ? "text-white" : "text-saldio-blue dark:text-saldio-dark-blue"
                }`}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <MenuGroup title="Keuangan">
        <MenuRow icon="pricetags" label="Kategori" onPress={() => navigation.navigate("Beranda", { screen: "ManageCategories" })} />
        <MenuRow icon="wallet" label="Budget Kategori" onPress={() => navigation.navigate("Beranda", { screen: "Budget" })} />
        <MenuRow icon="repeat" label="Transaksi Berulang" onPress={() => navigation.navigate("Beranda", { screen: "Recurring" })} />
      </MenuGroup>

      <MenuGroup title="Data">
        <MenuRow icon="cloud-download" label="Backup & Restore" onPress={() => navigation.navigate("Beranda", { screen: "Backup" })} />
      </MenuGroup>

      {pinLoaded && (
        <MenuGroup title="Keamanan">
          {!pinEnabled ? (
            <MenuRow
              icon="lock-closed"
              label="Aktifkan PIN"
              onPress={() => {
                setPinModal("enable");
                setPinModalVisible(true);
              }}
            />
          ) : (
            <>
              <MenuRow
                icon="lock-closed"
                label="Ubah PIN"
                onPress={() => {
                  setPinModal("change");
                  setPinModalVisible(true);
                }}
              />
              <MenuRow
                icon="lock-open"
                label="Nonaktifkan PIN"
                tone="muted"
                onPress={() => {
                  setPinModal("disable");
                  setPinModalVisible(true);
                }}
              />
            </>
          )}
        </MenuGroup>
      )}

      <MenuGroup title="Akun">
        <MenuRow
          icon="log-out"
          label="Keluar"
          onPress={() =>
            confirm({
              title: "Keluar?",
              message: isGuest
                ? "Data contoh Mode Tamu akan dibersihkan."
                : "Cache lokal di perangkat ini akan dibersihkan — datamu tetap aman di Google Drive dan akan dimuat ulang saat kamu masuk kembali.",
              confirmLabel: "Keluar",
              onConfirm: fullSignOut,
            })
          }
        />
        <MenuRow
          icon="trash"
          label="Hapus semua data"
          tone="danger"
          onPress={() =>
            confirm({
              title: "Hapus semua data?",
              message: "Seluruh dompet, transaksi, dan riwayat harga akan dihapus permanen dari perangkat ini.",
              confirmLabel: "Hapus Semua",
              onConfirm: () => resetAll(),
            })
          }
        />
      </MenuGroup>

      <Text className="mt-8 text-center font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">
        Saldio · data milikmu, di Drive milikmu
      </Text>

      <PinModal
        visible={pinModalVisible}
        mode={
          pinModal === "change" && !pinOldValue
            ? "change_old"
            : pinModal === "change" && pinOldValue
              ? "change_new"
              : pinModal === "disable"
                ? "disable"
                : "setup"
        }
        oldPin={pinOldValue || undefined}
        onDone={() => {
          setPinModalVisible(false);
          setPinOldValue("");
          isPinEnabled().then(setPinEnabled);
          clearPinVerification();
        }}
        onCancel={() => {
          setPinModalVisible(false);
          setPinOldValue("");
        }}
        onNeedChangeNew={(oldPin) => {
          setPinOldValue(oldPin);
        }}
      />
    </Screen>
  );
}


/** Kelompok menu: label kecil + satu kartu berisi baris-baris dengan garis pemisah. */
function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const rows = React.Children.toArray(children).flatMap((c) =>
    React.isValidElement(c) && c.type === React.Fragment
      ? React.Children.toArray((c.props as { children?: React.ReactNode }).children)
      : [c]
  );
  return (
    <View className="mt-5">
      <Text className="mb-1.5 ml-1 font-sans text-xs text-saldio-muted dark:text-saldio-dark-muted">{title}</Text>
      <View className="overflow-hidden rounded-2xl bg-white dark:bg-saldio-surface">
        {rows.map((row, i) => (
          <View key={i} className={i > 0 ? "border-t border-saldio-border dark:border-saldio-dark-border" : ""}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  tone = "default",
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  tone?: "default" | "muted" | "danger";
}) {
  const iconColor = tone === "danger" ? "#E23B3B" : tone === "muted" ? "#8A94A6" : "#3D51E0";
  const textClass =
    tone === "danger"
      ? "text-saldio-red dark:text-saldio-dark-red"
      : tone === "muted"
        ? "text-saldio-muted dark:text-saldio-dark-muted"
        : "text-saldio-ink dark:text-saldio-dark-ink";
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 px-4 py-3 active:opacity-70">
      <Ionicons name={icon} size={18} color={iconColor} />
      <Text className={`flex-1 font-sans-semibold text-sm ${textClass}`}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color="#8A94A6" />
    </Pressable>
  );
}
