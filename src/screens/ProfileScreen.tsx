import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Screen } from "../components/Screen";
import { ListGroup } from "../components/ListGroup";
import { ActionMenu } from "../components/ActionMenu";
import { Band } from "../components/Section";
import { useDarkColor } from "../lib/darkColors";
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
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const blue = useDarkColor("blue");
  const red = useDarkColor("red");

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

  const themeLabel = preference === "dark" ? "Gelap" : preference === "light" ? "Terang" : "Ikuti sistem";

  return (
    <Screen
      surface
      header={<Text className="mb-2 font-sans-semibold text-[20px] text-saldio-ink dark:text-saldio-dark-ink">Profil</Text>}
    >
      {/* Profil */}
      <View className="flex-row items-center gap-3.5 py-3">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-saldio-sky dark:bg-saldio-dark-sky">
          <Text className="font-sans-semibold text-[17px] text-saldio-blue dark:text-saldio-dark-blue">
            {(profile?.name ?? "P").slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">{profile?.name}</Text>
          <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted" numberOfLines={1}>
            {isGuest
              ? "Mode Tamu · data contoh"
              : profile?.email === "offline"
                ? "Tanpa akun Google · data di perangkat ini"
                : profile?.email}
          </Text>
        </View>
      </View>

      {isGuest ? (
        <Text className="mb-3 font-sans text-[13px] leading-[18px] text-saldio-muted dark:text-saldio-dark-muted">
          Data contoh — dibersihkan otomatis saat kamu keluar lalu masuk dengan Google.
        </Text>
      ) : null}

      {authError && (
        <View className="mb-3 gap-2 rounded-xl bg-saldio-red-bg p-3 dark:bg-saldio-dark-red-bg">
          <View className="flex-row items-start gap-2">
            <Ionicons name="alert-circle-outline" size={16} color={red} />
            <Text className="flex-1 font-sans text-[13px] leading-[18px] text-saldio-red dark:text-saldio-dark-red">
              Sesi Google-mu berakhir — sinkronisasi ke Drive berhenti sampai kamu masuk lagi. Perubahan tetap aman tersimpan di perangkat ini sementara waktu.
            </Text>
          </View>
          <Pressable
            onPress={fullSignOut}
            className="items-center rounded-lg bg-saldio-red py-2 active:opacity-80 dark:bg-saldio-dark-red"
          >
            <Text className="font-sans-semibold text-[13px] text-white">Masuk Ulang</Text>
          </Pressable>
        </View>
      )}

      {syncError && !authError && (
        <View className="mb-3 flex-row items-start gap-2 rounded-xl bg-saldio-red-bg p-3 dark:bg-saldio-dark-red-bg">
          <Ionicons name="warning-outline" size={16} color={red} />
          <Text className="flex-1 font-sans text-[13px] leading-[18px] text-saldio-red dark:text-saldio-dark-red">{syncError}</Text>
        </View>
      )}

      <Band />

      <MenuGroup title="Data">
        <MenuRow
          icon={online ? "cloud-done-outline" : "cloud-offline-outline"}
          label={online ? "Sinkron Google Drive" : "Mode offline"}
          value={online ? formatSyncTime(lastSyncTimestamp) : "Hanya di perangkat"}
          onPress={online ? handleSync : () => navigation.navigate("Beranda", { screen: "Backup" })}
          right={
            online ? (
              syncing ? <ActivityIndicator size="small" color={blue} /> : <Ionicons name="sync" size={18} color={blue} />
            ) : undefined
          }
          accessibilityLabel={online ? "Sinkron sekarang" : undefined}
        />
        <MenuRow icon="cloud-download-outline" label="Backup & Restore" onPress={() => navigation.navigate("Beranda", { screen: "Backup" })} />
      </MenuGroup>

      <MenuGroup title="Tampilan">
        <MenuRow icon="moon-outline" label="Tema" value={themeLabel} onPress={() => setThemeMenuOpen(true)} />
      </MenuGroup>

      <MenuGroup title="Keuangan">
        <MenuRow icon="pricetags-outline" label="Kategori" onPress={() => navigation.navigate("Beranda", { screen: "ManageCategories" })} />
        <MenuRow icon="pie-chart-outline" label="Budget Kategori" onPress={() => navigation.navigate("Beranda", { screen: "Budget" })} />
        <MenuRow icon="repeat-outline" label="Transaksi Berulang" onPress={() => navigation.navigate("Beranda", { screen: "Recurring" })} />
      </MenuGroup>

      {pinLoaded && (
        <MenuGroup title="Keamanan">
          {!pinEnabled ? (
            <MenuRow
              icon="lock-closed-outline"
              label="Aktifkan PIN"
              onPress={() => {
                setPinModal("enable");
                setPinModalVisible(true);
              }}
            />
          ) : (
            <>
              <MenuRow
                icon="lock-closed-outline"
                label="Ubah PIN"
                onPress={() => {
                  setPinModal("change");
                  setPinModalVisible(true);
                }}
              />
              <MenuRow
                icon="lock-open-outline"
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
          icon="log-out-outline"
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
          icon="trash-outline"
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

      <Text className="mt-8 text-center font-sans text-[12px] text-saldio-muted dark:text-saldio-dark-muted">
        Saldio · data milikmu, di Drive milikmu
      </Text>

      <ActionMenu
        visible={themeMenuOpen}
        onClose={() => setThemeMenuOpen(false)}
        items={([
          ["light", "Terang", "sunny"],
          ["dark", "Gelap", "moon"],
          ["system", "Ikuti sistem", "phone-portrait"],
        ] as const).map(([mode, label, icon]) => ({
          label: preference === mode ? `${label} ✓` : label,
          icon,
          onPress: () => {
            setPreference(mode);
            setThemeMenuOpen(false);
          },
        }))}
      />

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


/** Kelompok menu: judul abu kecil + baris rata penuh dengan garis pemisah. */
function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="mt-2">
      <Text className="pb-1 pt-4 font-sans-semibold text-[13px] text-saldio-muted dark:text-saldio-dark-muted">{title}</Text>
      <ListGroup flush inset={0}>
        {children}
      </ListGroup>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  value,
  right,
  tone = "default",
  accessibilityLabel,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  /** Nilai/status di kanan (mis. "Aktif", "Gelap"). */
  value?: string;
  /** Pengganti panah kanan (mis. tombol sinkron). */
  right?: React.ReactNode;
  tone?: "default" | "muted" | "danger";
  accessibilityLabel?: string;
}) {
  const soft = useDarkColor("soft");
  const muted = useDarkColor("muted");
  const red = useDarkColor("red");
  const iconColor = tone === "danger" ? red : tone === "muted" ? muted : soft;
  const textClass =
    tone === "danger"
      ? "text-saldio-red dark:text-saldio-dark-red"
      : tone === "muted"
        ? "text-saldio-muted dark:text-saldio-dark-muted"
        : "text-saldio-ink dark:text-saldio-dark-ink";
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      className="min-h-[56px] flex-row items-center gap-4 px-5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
    >
      <Ionicons name={icon} size={22} color={iconColor} />
      <Text className={`flex-1 font-sans text-[15.5px] ${textClass}`}>{label}</Text>
      {value ? <Text className="font-sans text-[14px] text-saldio-muted dark:text-saldio-dark-muted">{value}</Text> : null}
      {right ?? (tone === "danger" ? null : <Ionicons name="chevron-forward" size={18} color={muted} />)}
    </Pressable>
  );
}
