import React, { useState } from "react";
import { Linking, Text } from "react-native";
import { PrimaryButton } from "../components/PrimaryButton";
import { Screen, ScreenHeader } from "../components/Screen";

const WEB_URL = "https://saldio-dun.vercel.app";

// Metro memilih layar ini di Android dan iOS agar pdfjs-dist hanya dimuat di web.
export function ImportPdfScreen() {
  const [failed, setFailed] = useState(false);

  const openWeb = async () => {
    setFailed(false);
    try {
      await Linking.openURL(WEB_URL);
    } catch {
      setFailed(true);
    }
  };

  return (
    <Screen
      surface
      header={<ScreenHeader title="Impor Mutasi PDF" />}
      footer={<PrimaryButton label="Buka Saldio Web" onPress={openWeb} />}
    >
      <Text className="font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">
        Lanjutkan impor di browser
      </Text>
      <Text className="mt-2 font-sans text-[15px] leading-6 text-saldio-soft dark:text-saldio-dark-soft">
        Di Beranda Saldio Web, ketuk Impor PDF, pilih dompet tujuan, lalu pilih file mutasi.
      </Text>
      <Text className="mt-3 font-sans text-[14px] leading-5 text-saldio-muted dark:text-saldio-dark-muted">
        Jika memakai sinkronisasi Google Drive, masuk dengan akun yang sama. Data lokal aplikasi dan browser tersimpan terpisah.
      </Text>
      {failed && (
        <Text selectable accessibilityRole="alert" className="mt-4 font-sans text-[14px] text-saldio-ink dark:text-saldio-dark-ink">
          Browser gagal dibuka. Salin alamat ini ke browser Anda: {WEB_URL}
        </Text>
      )}
    </Screen>
  );
}
