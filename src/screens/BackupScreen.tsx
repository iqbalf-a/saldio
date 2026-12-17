import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { useConfirm } from "../components/ConfirmModal";
import { useAppData } from "../state/AppDataContext";
import type { AppData } from "../lib/types";
import { isPinEnabled, verifyPin, getCachedEncryptionKey, getLockoutRemaining } from "../lib/pin";
import { encryptWithKey, decryptWithKey, isEncryptedPayload } from "../lib/crypto";
import { useDarkColor } from "../lib/darkColors";
import { MenuGroup, MenuRow } from "../components/Menu";
import { INPUT_BOX, Note } from "../components/Form";

export function BackupScreen({ navigation }: { navigation: any }) {
  const muted = useDarkColor("muted");
  const { data, replaceAll } = useAppData();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PIN input state
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinMode, setPinMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [pendingData, setPendingData] = useState<string | null>(null);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);

  // Countdown timer saat lockout — sama dengan PinLockScreen
  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const id = setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1000) { clearInterval(id); return 0; }
        return prev - 1000;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [lockoutRemaining > 0]);

  const exportData = async () => {
    try {
      setBusy(true);
      const json = JSON.stringify(data, null, 2);

      const pinActive = await isPinEnabled();
      if (pinActive) {
        // PIN aktif → tampilkan input PIN untuk enkripsi
        setPendingData(json);
        setPinMode("encrypt");
        setPinInput("");
        setError(null);
        // Cek lockout
        const remaining = await getLockoutRemaining();
        setLockoutRemaining(remaining);
        setPinModalVisible(true);
        setBusy(false);
        return;
      }

      // Tidak ada PIN → export plain
      downloadPlain(json);
    } catch {
      setError("Gagal membuat file backup. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const downloadPlain = (json: string) => {
    if (Platform.OS === "web") {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `saldio-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      confirm({
        title: "Salin backup?",
        message: "Backup tersimpan di cache. Anda perlu menyalin JSON ini secara manual ke file backup.",
        confirmLabel: "Salin ke Clipboard",
        onConfirm: async () => {
          try {
            const Clipboard = await import("expo-clipboard");
            await Clipboard.setStringAsync(json);
          } catch {
            setError("Gagal menyalin ke clipboard. Copy manual saja.");
          }
        },
      });
    }
  };

  const handlePinSubmit = async () => {
    if (pinInput.length !== 6) {
      setError("PIN harus 6 digit.");
      return;
    }

    // Verifikasi PIN lewat jalur yang sama dengan PinLockScreen
    // (sudah punya lockout escalation)
    const result = await verifyPin(pinInput);
    if (!result.ok) {
      setLockoutRemaining(result.lockoutRemaining);
      setError(
        result.lockoutRemaining > 0
          ? `Terlalu banyak percobaan. Tunggu ${Math.ceil(result.lockoutRemaining / 1000)} detik`
          : "PIN salah."
      );
      setPinInput("");
      return;
    }

    // PIN benar — ambil kunci enkripsi dari cache
    const key = getCachedEncryptionKey();
    if (!key) {
      setError("Terjadi kesalahan internal. Coba lagi.");
      return;
    }

    setPinModalVisible(false);
    setBusy(true);

    try {
      if (pinMode === "encrypt" && pendingData) {
        const encrypted = await encryptWithKey(pendingData, key);
        downloadPlain(JSON.stringify({ v: 2, iv: encrypted.iv, data: encrypted.data }));
      } else if (pinMode === "decrypt" && pendingData) {
        const payload = JSON.parse(pendingData);
        const decrypted = await decryptWithKey(payload, key);
        if (!decrypted) {
          setError("Data backup korup.");
          return;
        }
        const json = JSON.parse(decrypted) as AppData;
        if (!json.wallets || !json.transactions || !json.goldPriceLog) {
          setError("File tidak valid. Pastikan file backup dari Saldio.");
          return;
        }
        confirm({
          title: "Import data?",
          message: "Data saat ini akan diganti dengan data dari file backup. Tindakan ini tidak bisa dibatalkan.",
          confirmLabel: "Import",
          onConfirm: () => {
            replaceAll(json);
            navigation.goBack();
          },
        });
      }
    } catch {
      setError("Gagal memproses data. Coba lagi.");
    } finally {
      setBusy(false);
      setPendingData(null);
    }
  };

  const importData = async () => {
    try {
      setBusy(true);
      setError(null);

      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      let content: string;
      if (Platform.OS === "web") {
        const response = await fetch(result.assets[0].uri);
        content = await response.text();
      } else {
        const response = await fetch(result.assets[0].uri);
        content = await response.text();
      }

      // Cek apakah file terenkripsi
      if (isEncryptedPayload(content)) {
        const pinActive = await isPinEnabled();
        if (!pinActive) {
          setError("File terenkripsi tapi PIN tidak aktif. Aktifkan PIN dulu.");
          return;
        }
        // Minta PIN untuk dekripsi
        setPendingData(content);
        setPinMode("decrypt");
        setPinInput("");
        setError(null);
        // Cek lockout
        const remaining = await getLockoutRemaining();
        setLockoutRemaining(remaining);
        setPinModalVisible(true);
        setBusy(false);
        return;
      }

      // Plain JSON
      const json = JSON.parse(content) as AppData;
      if (!json.wallets || !json.transactions || !json.goldPriceLog) {
        setError("File tidak valid. Pastikan file backup dari Saldio.");
        return;
      }

      confirm({
        title: "Import data?",
        message: "Data saat ini akan diganti dengan data dari file backup. Tindakan ini tidak bisa dibatalkan.",
        confirmLabel: "Import",
        onConfirm: () => {
          replaceAll(json);
          navigation.goBack();
        },
      });
    } catch {
      setError("Gagal membaca file. Pastikan file JSON valid.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen surface header={<ScreenHeader title="Backup & Restore" />}>

      {/* PIN input modal — menggunakan PIN asli aplikasi (bukan passphrase bebas) */}
      {pinModalVisible && (
        <View className="absolute inset-0 z-50 items-center justify-center bg-black/50">
          <View className="mx-8 w-full max-w-[360px] rounded-2xl bg-white p-6 dark:bg-saldio-dark-card">
            <Text className="text-center font-sans-bold text-lg text-saldio-ink dark:text-saldio-dark-ink">
              {pinMode === "encrypt" ? "PIN untuk Enkripsi Backup" : "PIN untuk Dekripsi Backup"}
            </Text>
            <Text className="mt-2 text-center font-sans text-sm text-saldio-muted dark:text-saldio-dark-muted">
              Masukkan PIN aplikasi Anda (6 digit)
            </Text>
            <TextInput
              className={`${INPUT_BOX} mt-4 h-12 px-4 text-center font-sans-medium text-lg tracking-[4px] text-saldio-ink dark:text-saldio-dark-ink`}
              placeholder="PIN 6 digit"
              placeholderTextColor={muted}
              keyboardType="numeric"
              maxLength={6}
              secureTextEntry
              autoFocus
              value={pinInput}
              onChangeText={setPinInput}
            />
            {lockoutRemaining > 0 && (
              <Text className="mt-2 text-center font-sans text-xs text-saldio-red dark:text-saldio-dark-red">
                Terlalu banyak percobaan. Tunggu {Math.ceil(lockoutRemaining / 1000)} detik
              </Text>
            )}
            <View className="mt-4 flex-row gap-3">
              <Pressable
                onPress={() => { setPinModalVisible(false); setPendingData(null); setLockoutRemaining(0); }}
                className="h-12 flex-1 items-center justify-center rounded-[10px] border border-saldio-border active:opacity-80 dark:border-saldio-dark-border"
              >
                <Text className="font-sans-semibold text-sm text-saldio-muted dark:text-saldio-dark-muted">Batal</Text>
              </Pressable>
              <View className="flex-1">
              <PrimaryButton
                label={pinMode === "encrypt" ? "Enkripsi" : "Dekripsi"}
                onPress={handlePinSubmit}
                disabled={pinInput.length !== 6 || lockoutRemaining > 0}
              />
              </View>
            </View>
          </View>
        </View>
      )}

      <Text className="font-sans text-[14px] leading-5 text-saldio-soft dark:text-saldio-dark-soft">
        Simpan salinan datamu sebagai file JSON, atau kembalikan dari file backup sebelumnya.
      </Text>

      <MenuGroup title="Data saat ini">
        <MenuRow icon="wallet-outline" label="Dompet" value={String(data.wallets.length)} />
        <MenuRow icon="swap-vertical-outline" label="Transaksi" value={String(data.transactions.length)} />
        <MenuRow icon="trending-up-outline" label="Riwayat harga emas" value={`${data.goldPriceLog.length} entri`} />
      </MenuGroup>

      <MenuGroup title="Cadangan">
        <MenuRow
          icon="cloud-upload-outline"
          label="Ekspor data"
          value="File JSON"
          onPress={exportData}
          disabled={busy}
          right={busy ? <ActivityIndicator size="small" color={muted} /> : undefined}
        />
        <MenuRow icon="cloud-download-outline" label="Impor data" onPress={importData} disabled={busy} />
      </MenuGroup>

      {error ? (
        <Note icon="alert-circle-outline" tone="danger" className="mt-4">
          {error}
        </Note>
      ) : null}

      <Note className="mt-5">
        Impor akan mengganti seluruh data saat ini. Jika PIN aktif, file backup dienkripsi dengan PIN-mu. Simpan file
        di tempat yang aman.
      </Note>
    </Screen>
  );
}
