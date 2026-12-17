import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { categoryByKey } from "../lib/categories";
import { useAppData } from "../state/AppDataContext";
import { useDarkColor } from "../lib/darkColors";
import { useTheme } from "./ThemeProvider";

/** Pakai varian ikon garis bila tersedia (lebih tenang daripada ikon penuh). */
function outlineIcon(name: string): string {
  const glyphs = (Ionicons as unknown as { glyphMap?: Record<string, number> }).glyphMap;
  const outline = `${name}-outline`;
  return glyphs && outline in glyphs ? outline : name;
}

/**
 * Ikon kategori dalam lingkaran netral. `tinted` memakai warna kategori
 * (untuk pemilih kategori, di mana warna membantu membedakan).
 */
export function CategoryIcon({
  category,
  size = 40,
  tinted = false,
}: {
  category?: string;
  size?: number;
  tinted?: boolean;
}) {
  const { data } = useAppData();
  const soft = useDarkColor("soft");
  const { isDark } = useTheme();
  const cat = categoryByKey(category, data.customCategories);
  // Latar pastel terlalu terang di mode gelap; pakai warna kategori transparan.
  const tintBg = isDark && /^#[0-9a-f]{6}$/i.test(cat.color) ? `${cat.color}2E` : cat.background;
  return (
    <View
      className={`items-center justify-center rounded-full ${tinted ? "" : "bg-saldio-bg dark:bg-saldio-dark-bg"}`}
      style={{ width: size, height: size, ...(tinted ? { backgroundColor: tintBg } : null) }}
    >
      <Ionicons name={outlineIcon(cat.icon) as never} size={size * 0.46} color={tinted ? cat.color : soft} />
    </View>
  );
}
