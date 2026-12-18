import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen, ScreenHeader } from "../components/Screen";
import { ListGroup } from "../components/ListGroup";
import { PrimaryButton } from "../components/PrimaryButton";
import { useAppData } from "../state/AppDataContext";
import { allCategories, CATEGORIES, CATEGORY_KIND_LABELS } from "../lib/categories";
import type { CategoryKind } from "../lib/types";
import { useConfirm } from "../components/ConfirmModal";
import { useTheme } from "../components/ThemeProvider";
import { CategoryIcon } from "../components/CategoryIcon";
import { ChoiceChip, FieldLabel, INPUT_BOX } from "../components/Form";
import { useDarkColor } from "../lib/darkColors";
import type { Category } from "../lib/categories";
import type { HomeScreenProps } from "../navigation/types";

const ICON_OPTIONS = [
  "restaurant", "bicycle", "basket", "flash", "film", "briefcase",
  "swap-horizontal", "apps", "heart", "cart", "cafe", "gift",
  "home", "car", "airplane", "paw", "musical-notes", "book",
  "fitness", "medkit", "school", "pencil", "build", "game-controller",
];

export function ManageCategoriesScreen({ navigation }: HomeScreenProps<"ManageCategories">) {
  const { data, addCustomCategory, updateCustomCategory, removeCustomCategory } = useAppData();
  const confirm = useConfirm();
  const { isDark } = useTheme();
  const soft = useDarkColor("soft");
  const blue = useDarkColor("blue");
  const red = useDarkColor("red");
  const COLOR_OPTIONS = [
    { color: "#E86A33", background: "#FDEEE4" },
    { color: "#2F6BFF", background: "#E8F0FE" },
    { color: "#8B5CF6", background: "#F1EAFE" },
    { color: "#D9A400", background: "#FEF6DC" },
    { color: "#D23B2F", background: "#FDE8E8" },
    { color: "#0E8A4E", background: "#E6F4EC" },
    { color: "#0EA5E9", background: "#E6F6FE" },
    { color: "#EC4899", background: "#FDE8F3" },
    { color: "#F97316", background: "#FEE9D6" },
    { color: isDark ? "#94A3B8" : "#5C616B", background: isDark ? "#2A3456" : "#EDF1F7" },
  ];
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [name, setName] = useState("");
  const [icon, setIcon] = useState("apps");
  const [colorIdx, setColorIdx] = useState(0);
  const [kind, setKind] = useState<CategoryKind>("expense");

  const customList = data.customCategories ?? [];
  const all = allCategories(customList);

  const startAdd = () => {
    setEditing(null);
    setAdding(true);
    setName("");
    setIcon("apps");
    setKind("expense");
    setColorIdx(0);
  };

  const startEdit = (cat: Category) => {
    setAdding(false);
    setEditing(cat.key);
    setName(cat.label);
    setIcon(cat.icon);
    setKind(cat.kind);
    const idx = COLOR_OPTIONS.findIndex((c) => c.color === cat.color);
    setColorIdx(idx >= 0 ? idx : 0);
  };

  const cancel = () => {
    setAdding(false);
    setEditing(null);
  };

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const palette = COLOR_OPTIONS[colorIdx];
    if (adding) {
      addCustomCategory({ label: trimmed, icon, color: palette.color, background: palette.background, kind });
    } else if (editing) {
      updateCustomCategory(editing, { label: trimmed, icon, color: palette.color, background: palette.background, kind });
    }
    cancel();
  };

  const handleDelete = (cat: Category) => {
    confirm({
      title: `Hapus "${cat.label}"?`,
      message: "Kategori kustom akan dihapus. Transaksi yang sudah ada tetap memakai nama kategori sebelumnya.",
      confirmLabel: "Hapus",
      onConfirm: () => {
        removeCustomCategory(cat.key);
        if (editing === cat.key) cancel();
      },
    });
  };

  const palette = COLOR_OPTIONS[colorIdx];
  const isFormOpen = adding || editing !== null;

  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";

  return (
    <Screen
      surface
      header={
        <ScreenHeader
          title="Kategori"
          right={
            !isFormOpen ? (
              <Pressable onPress={startAdd} hitSlop={8} accessibilityLabel="Tambah kategori" className="flex-row items-center gap-1 active:opacity-70">
                <Ionicons name="add" size={18} color={blue} />
                <Text className="font-sans-semibold text-[14px] text-saldio-blue dark:text-saldio-dark-blue">Tambah</Text>
              </Pressable>
            ) : undefined
          }
        />
      }
    >
      <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">
        {CATEGORIES.length} bawaan · {customList.length} kustom
      </Text>

      {/* Form tambah / edit */}
      {isFormOpen && (
        <View className="mt-4 rounded-xl border border-saldio-border p-4 dark:border-saldio-dark-border">
          <Text className="mb-4 font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
            {adding ? "Kategori baru" : "Edit kategori"}
          </Text>

          <FieldLabel>Nama</FieldLabel>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="mis. Kopi, Parkir, Langganan…"
            placeholderTextColor={placeholderColor}
            className={`${INPUT_BOX} h-12 px-3.5 font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink`}
            autoFocus
          />

          <FieldLabel className="mt-4">Dipakai untuk</FieldLabel>
          <View className="flex-row flex-wrap gap-2">
            {(["expense", "income", "both"] as const).map((k) => (
              <ChoiceChip key={k} label={CATEGORY_KIND_LABELS[k]} active={kind === k} onPress={() => setKind(k)} />
            ))}
          </View>

          <FieldLabel className="mt-4">Ikon</FieldLabel>
          <View className="flex-row flex-wrap gap-2">
            {ICON_OPTIONS.map((ic) => {
              const active = icon === ic;
              return (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  accessibilityLabel={`Ikon ${ic}`}
                  accessibilityState={{ selected: active }}
                  className={`h-10 w-10 items-center justify-center rounded-[10px] border ${
                    active
                      ? "border-saldio-blue bg-saldio-sky dark:border-saldio-dark-blue dark:bg-saldio-dark-sky"
                      : "border-saldio-border dark:border-saldio-dark-border"
                  }`}
                >
                  <Ionicons name={ic as keyof typeof Ionicons.glyphMap} size={18} color={active ? blue : soft} />
                </Pressable>
              );
            })}
          </View>

          <FieldLabel className="mt-4">Warna</FieldLabel>
          <View className="flex-row flex-wrap gap-2.5">
            {COLOR_OPTIONS.map((c, i) => (
              <Pressable
                key={c.color}
                onPress={() => setColorIdx(i)}
                accessibilityLabel={`Warna ${i + 1}`}
                accessibilityState={{ selected: colorIdx === i }}
                className={`h-8 w-8 items-center justify-center rounded-full ${colorIdx === i ? "border-2 border-saldio-ink dark:border-saldio-dark-ink" : ""}`}
              >
                <View className="h-6 w-6 rounded-full" style={{ backgroundColor: c.color }} />
              </Pressable>
            ))}
          </View>

          {/* Pratinjau — tampil seperti di pemilih kategori form transaksi */}
          <View className="mt-4 flex-row items-center gap-2.5">
            <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: isDark ? `${palette.color}2E` : palette.background }}>
              <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={17} color={palette.color} />
            </View>
            <Text className="font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
              {name.trim() || "Pratinjau"}
            </Text>
          </View>

          <View className="mt-5 flex-row gap-3">
            <Pressable
              onPress={cancel}
              className="h-12 flex-1 items-center justify-center rounded-[10px] border border-saldio-border active:opacity-80 dark:border-saldio-dark-border"
            >
              <Text className="font-sans-semibold text-[15px] text-saldio-soft dark:text-saldio-dark-soft">Batal</Text>
            </Pressable>
            <View className="flex-1">
              <PrimaryButton label="Simpan" onPress={save} disabled={!name.trim()} />
            </View>
          </View>
        </View>
      )}

      {customList.length > 0 && (
        <>
          <Text className="pb-1 pt-5 font-sans-semibold text-[13px] text-saldio-muted dark:text-saldio-dark-muted">Kustom</Text>
          <ListGroup flush inset={70}>
            {customList.map((cat) => {
              const matched = all.find((c) => c.key === cat.key);
              if (!matched) return null;
              return (
                <View key={cat.key} className="min-h-[56px] flex-row items-center gap-3.5 px-5">
                  <CategoryIcon category={matched.key} size={36} />
                  <View className="flex-1">
                    <Text className="font-sans text-[15.5px] text-saldio-ink dark:text-saldio-dark-ink">{matched.label}</Text>
                    <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                      {CATEGORY_KIND_LABELS[matched.kind]}
                    </Text>
                  </View>
                  <Pressable
                    hitSlop={8}
                    onPress={() => startEdit(matched)}
                    accessibilityLabel={`Edit ${matched.label}`}
                    className="h-9 w-9 items-center justify-center active:opacity-60"
                  >
                    <Ionicons name="create-outline" size={18} color={soft} />
                  </Pressable>
                  <Pressable
                    hitSlop={8}
                    onPress={() => handleDelete(matched)}
                    accessibilityLabel={`Hapus ${matched.label}`}
                    className="h-9 w-9 items-center justify-center active:opacity-60"
                  >
                    <Ionicons name="trash-outline" size={18} color={red} />
                  </Pressable>
                </View>
              );
            })}
          </ListGroup>
        </>
      )}

      <Text className="pb-1 pt-5 font-sans-semibold text-[13px] text-saldio-muted dark:text-saldio-dark-muted">Bawaan</Text>
      <ListGroup flush inset={70}>
        {CATEGORIES.map((cat) => (
          <View key={cat.key} className="min-h-[56px] flex-row items-center gap-3.5 px-5">
            <CategoryIcon category={cat.key} size={36} />
            <View className="flex-1">
              <Text className="font-sans text-[15.5px] text-saldio-ink dark:text-saldio-dark-ink">{cat.label}</Text>
              <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                {cat.key === "Emas" ? "Khusus dompet emas" : cat.key === "Transfer" ? "Antar dompet" : CATEGORY_KIND_LABELS[cat.kind]}
              </Text>
            </View>
          </View>
        ))}
      </ListGroup>
    </Screen>
  );
}
