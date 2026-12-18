import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useDarkColor } from "../lib/darkColors";

interface ScreenProps {
  children: React.ReactNode;
  /** Scroll konten (default true) */
  scroll?: boolean;
  padded?: boolean;
  /** Judul/header yang tetap di atas — tidak ikut scroll. */
  header?: React.ReactNode;
  /** Indeks anak langsung yang menempel di atas saat di-scroll (mis. label tanggal). */
  stickyHeaderIndices?: number[];
  /** Ruang kosong di bawah konten (mis. agar tidak tertutup tombol +). */
  bottomInset?: number;
  /**
   * Latar putih (gelap: kartu) seperti halaman utama; bagian dipisah <Band />.
   * Default: latar abu dengan kartu putih di atasnya.
   */
  surface?: boolean;
  /** Bagian tetap di bawah (mis. tombol Simpan), tidak ikut scroll. */
  footer?: React.ReactNode;
}

/** Wrapper layar: latar saldio-bg + safe area top. */
export function Screen({
  children,
  scroll = true,
  padded = true,
  header,
  stickyHeaderIndices,
  bottomInset = 24,
  surface = false,
  footer,
}: ScreenProps) {
  const bg = surface ? "bg-white dark:bg-saldio-dark-card" : "bg-saldio-bg dark:bg-saldio-dark-bg";
  const insets = useSafeAreaInsets();
  const pad = padded ? "px-5" : "";
  const fixedHeader = header ? <View className={`${pad} pb-1`}>{header}</View> : null;
  if (!scroll) {
    return (
      <View className={`flex-1 ${bg} ${pad}`} style={{ paddingTop: insets.top + 14 }}>
        {header}
        {children}
      </View>
    );
  }
  return (
    <View className={`flex-1 ${bg}`} style={{ paddingTop: insets.top + 14 }}>
      {fixedHeader}
      <ScrollView
        className={`flex-1 ${pad}`}
        contentContainerStyle={{ paddingBottom: bottomInset }}
        keyboardShouldPersistTaps="handled"
        stickyHeaderIndices={stickyHeaderIndices}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View className="border-t border-saldio-border bg-white px-5 pb-3 pt-3 dark:border-saldio-dark-border dark:bg-saldio-dark-card">
          {footer}
        </View>
      ) : null}
    </View>
  );
}

interface HeaderProps {
  title?: string;
  /** Elemen di samping judul (mis. badge dompet) */
  leading?: React.ReactNode;
  right?: React.ReactNode;
  onBack?: () => void;
}

/** Header dengan tombol kembali, judul, dan aksi kanan. */
export function ScreenHeader({ title, leading, right, onBack }: HeaderProps) {
  const navigation = useNavigation();
  const ink = useDarkColor("ink");
  return (
    <View className="mb-4 flex-row items-center gap-3">
      <Pressable
        hitSlop={10}
        accessibilityLabel="Kembali"
        onPress={onBack ?? (() => navigation.goBack())}
        className="-ml-1.5 h-9 w-9 items-center justify-center active:opacity-60"
      >
        <Ionicons name="chevron-back" size={24} color={ink} />
      </Pressable>
      {leading}
      {title ? (
        <Text className="flex-1 font-sans-semibold text-xl text-saldio-ink dark:text-saldio-dark-ink" numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View className="flex-1" />
      )}
      {right}
    </View>
  );
}
