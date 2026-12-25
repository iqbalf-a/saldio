import React, { useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { Screen, ScreenHeader } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { WalletBadge } from "../components/WalletBadge";
import { allCategories, categoryByKey } from "../lib/categories";
import { formatRupiah, formatShortDate, formatSignedRupiah } from "../lib/format";
import { walletBalance } from "../lib/balances";
import { extractPdfLines, PdfPasswordError } from "../lib/pdf/extract";
import { parseStatement, PARSER_LABELS } from "../lib/pdf/parsers";
import type { ParsedTransaction } from "../lib/pdf/parseCommon";
import { findDuplicates, type DuplicateMatch } from "../lib/pdf/dedupe";
import type { TransactionSource } from "../lib/types";
import { newId } from "../lib/ids";
import { useConfirm } from "../components/ConfirmModal";
import { useAppData } from "../state/AppDataContext";
import type { HomeScreenProps } from "../navigation/types";
import { useTheme } from '../components/ThemeProvider';
import { ListGroup } from "../components/ListGroup";
import { CategoryIcon } from "../components/CategoryIcon";
import { FieldLabel, INPUT_BOX, Note } from "../components/Form";
import { TABULAR } from "../components/Section";
import { useDarkColor } from "../lib/darkColors";

type Step = 1 | 2 | 3 | 4;

interface ReviewRow extends ParsedTransaction {
  key: string;
  selected: boolean;
  /** Transaksi tersimpan yang sama persis (tanggal, nominal, arah), bila ada. */
  match: DuplicateMatch | null;
}

type ParseStage = "open" | "format" | "extract" | "categorize" | "done";

const SOURCE_BY_TEMPLATE: Record<string, TransactionSource> = {
  bca: "import_pdf_bca",
  mandiri: "import_pdf_mandiri",
  bank_jago: "import_pdf_bank_jago",
  neo_bank: "import_pdf_neo_bank",
  super_bank: "import_pdf_super_bank",
};

function StepBar({ step }: { step: Step }) {
  return (
    <View className="mb-5 flex-row gap-1.5">
      {[1, 2, 3, 4].map((s) => (
        <View
          key={s}
          className={`h-[3px] flex-1 rounded-full ${
            s <= step ? "bg-saldio-blue dark:bg-saldio-dark-blue" : "bg-saldio-border dark:bg-saldio-dark-border"
          }`}
        />
      ))}
    </View>
  );
}

function StageRow({ label, state }: { label: string; state: "done" | "active" | "pending" }) {
  const green = useDarkColor("green");
  const blue = useDarkColor("blue");
  return (
    <View className="flex-row items-center gap-3 py-2">
      {state === "done" ? (
        <Ionicons name="checkmark-circle" size={18} color={green} />
      ) : state === "active" ? (
        <ActivityIndicator size={16} color={blue} />
      ) : (
        <View className="h-[18px] w-[18px] rounded-full border-2 border-saldio-border dark:border-saldio-dark-border" />
      )}
      <Text
        className={`font-sans text-[14.5px] ${
          state === "pending" ? "text-saldio-muted dark:text-saldio-dark-muted" : "text-saldio-ink dark:text-saldio-dark-ink"
        }`}
      >
        {label}
      </Text>
    </View>
  );
}

export function ImportPdfScreen({ route, navigation }: HomeScreenProps<"ImportPdf">) {
  const { data, addTransactions, deleteTransactionsByBatch } = useAppData();
  const confirm = useConfirm();
  const { isDark } = useTheme();
  const soft = useDarkColor("soft");
  const muted = useDarkColor("muted");
  const blue = useDarkColor("blue");
  const green = useDarkColor("green");
  const wallet = data.wallets.find((w) => w.id === route.params.walletId);

  const [step, setStep] = useState<Step>(1);
  const [file, setFile] = useState<{ uri: string; name: string } | null>(null);
  const [password, setPassword] = useState("");
  const [needPassword, setNeedPassword] = useState(false);
  const [stage, setStage] = useState<ParseStage>("open");
  const [pageCount, setPageCount] = useState(0);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [imported, setImported] = useState({ count: 0, skipped: 0, inflow: 0, outflow: 0 });
  const [lastBatchId, setLastBatchId] = useState<string | null>(null);

  const parserLabel = wallet ? PARSER_LABELS[wallet.template] ?? wallet.name : "";
  const selectedCount = rows.filter((r) => r.selected).length;
  const duplicateCount = rows.filter((r) => r.match).length;

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) return;
    setFile({ uri: result.assets[0].uri, name: result.assets[0].name });
    setPassword("");
    setNeedPassword(false);
    setError(null);
  };

  const startParse = async () => {
    if (!file || !wallet) return;
    setStep(2);
    setError(null);
    try {
      setStage("open");
      const { lines, pageCount: pages } = await extractPdfLines(
        file.uri,
        password.trim() || undefined
      );
      setPageCount(pages);
      setStage("format");
      const parsed = parseStatement(wallet.template, lines);
      setStage("extract");
      if (parsed.length === 0) {
        setError(
          `Tidak ada transaksi yang dikenali di file ini. Pastikan file adalah e-statement resmi ${parserLabel}.`
        );
        setStep(1);
        return;
      }
      setStage("categorize");
      // Deteksi duplikat ketat: tanggal + nominal + arah harus sama persis;
      // lihat src/lib/pdf/dedupe.ts untuk aturannya.
      const matches = findDuplicates(parsed, data.transactions, wallet.id);
      const review: ReviewRow[] = parsed.map((p, i) => ({
        ...p,
        key: `row_${i}`,
        selected: matches[i] === null,
        match: matches[i],
      }));
      setRows(review);
      setStage("done");
      setStep(3);
    } catch (e) {
      if (e instanceof PdfPasswordError) {
        setNeedPassword(true);
        setError(
          e.wrongPassword
            ? "Password salah — periksa lagi lalu coba ulang."
            : "PDF ini terkunci. Masukkan password dari bank (biasanya tanggal lahir, mis. HHBBTTTT)."
        );
      } else {
        setError(
          "Gagal membaca PDF di perangkat ini. Coba lewat Saldio versi web, atau catat transaksi secara manual."
        );
      }
      setStep(1);
    }
  };

  const doImport = () => {
    if (!wallet) return;
    const source = SOURCE_BY_TEMPLATE[wallet.template] ?? "manual";
    const batchId = newId("batch");
    const chosen = rows.filter((r) => r.selected);
    addTransactions(
      chosen.map((r) => ({
        walletId: wallet.id,
        date: r.date,
        type: r.direction === "in" ? ("income" as const) : ("expense" as const),
        amount: r.amount,
        category: r.category,
        note: r.description,
        source,
        importBatch: batchId,
      }))
    );
    setImported({
      count: chosen.length,
      skipped: rows.length - chosen.length,
      inflow: chosen.filter((r) => r.direction === "in").reduce((s, r) => s + r.amount, 0),
      outflow: chosen.filter((r) => r.direction === "out").reduce((s, r) => s + r.amount, 0),
    });
    setLastBatchId(batchId);
    setStep(4);
  };

  const reset = () => {
    setStep(1);
    setFile(null);
    setPassword("");
    setNeedPassword(false);
    setRows([]);
    setError(null);
    setStage("open");
  };

  if (!wallet) {
    navigation.goBack();
    return null;
  }

  const stageState = (s: ParseStage): "done" | "active" | "pending" => {
    const order: ParseStage[] = ["open", "format", "extract", "categorize", "done"];
    const cur = order.indexOf(stage);
    const idx = order.indexOf(s);
    if (idx < cur) return "done";
    if (idx === cur) return "active";
    return "pending";
  };

  const placeholderColor = isDark ? "#5A5F68" : "#A9ADB5";
  const editingDirection = rows.find((r) => r.key === editingKey)?.direction;
  const toggleRow = (key: string) =>
    setRows((prev) => prev.map((x) => (x.key === key ? { ...x, selected: !x.selected } : x)));

  return (
    <Screen
      surface
      header={
        step === 1 ? (
          <ScreenHeader title="Impor Mutasi PDF" />
        ) : step === 3 ? (
          <ScreenHeader title="Tinjau Transaksi" onBack={reset} />
        ) : undefined
      }
      footer={
        step === 1 ? (
          <PrimaryButton label="Lanjut" onPress={startParse} disabled={!file} />
        ) : step === 3 ? (
          <PrimaryButton label={`Impor ${selectedCount} Transaksi`} onPress={doImport} disabled={selectedCount === 0} />
        ) : undefined
      }
    >
      {/* Langkah 1 — pilih file */}
      {step === 1 && (
        <>
          <StepBar step={1} />
          <View className="flex-row items-center gap-3">
            <WalletBadge name={wallet.name} template={wallet.template} type={wallet.type} size={40} />
            <View className="flex-1">
              <Text className="font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink">{wallet.name}</Text>
              <Text className="mt-0.5 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                Format mutasi {parserLabel}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={pickFile}
            accessibilityLabel={file ? "Ganti file PDF" : "Pilih file PDF mutasi"}
            className="mt-5 items-center rounded-xl border border-dashed border-saldio-border px-6 py-9 active:opacity-80 dark:border-saldio-dark-border"
          >
            <Ionicons name={file ? "document-text-outline" : "cloud-upload-outline"} size={30} color={file ? blue : soft} />
            <Text
              numberOfLines={1}
              className="mt-3 font-sans-semibold text-[15px] text-saldio-ink dark:text-saldio-dark-ink"
            >
              {file ? file.name : "Pilih file PDF mutasi"}
            </Text>
            <Text className="mt-1 text-center font-sans text-[13px] leading-[18px] text-saldio-muted dark:text-saldio-dark-muted">
              {file
                ? "Ketuk untuk mengganti file"
                : `e-Statement resmi dari aplikasi ${parserLabel}, maksimal 12 bulan terakhir`}
            </Text>
            {!file ? (
              <Text className="mt-3 font-sans-semibold text-[14px] text-saldio-blue dark:text-saldio-dark-blue">Telusuri file</Text>
            ) : null}
          </Pressable>

          {needPassword ? (
            <View className="mt-5">
              <FieldLabel>Password PDF</FieldLabel>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Masukkan password dari bank"
                placeholderTextColor={placeholderColor}
                secureTextEntry
                autoCapitalize="none"
                className={`${INPUT_BOX} h-12 px-3.5 font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink`}
              />
            </View>
          ) : null}

          {error ? (
            <Note icon="alert-circle-outline" tone="danger" className="mt-4">
              {error}
            </Note>
          ) : null}

          <Note icon="shield-checkmark-outline" className="mt-5">
            File diproses di perangkat kamu, lalu disimpan ke Google Drive milikmu. Saldio tidak punya server sendiri.
          </Note>
        </>
      )}

      {/* Langkah 2 — membaca */}
      {step === 2 && (
        <>
          <StepBar step={2} />
          <View className="pt-10">
            <Text className="font-sans-semibold text-[20px] text-saldio-ink dark:text-saldio-dark-ink">Membaca mutasi…</Text>
            <Text numberOfLines={1} className="mt-1 font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">
              {file?.name}
              {pageCount > 0 ? ` · ${pageCount} halaman` : ""}
            </Text>
            <View className="mt-6 border-t border-saldio-border pt-3 dark:border-saldio-dark-border">
              <StageRow label="Membuka dokumen" state={stageState("open")} />
              <StageRow label={`Mengenali format ${parserLabel}`} state={stageState("format")} />
              <StageRow label="Mengekstrak transaksi…" state={stageState("extract")} />
              <StageRow label="Menebak kategori" state={stageState("categorize")} />
            </View>
            <Pressable onPress={reset} className="mt-8 self-start active:opacity-70">
              <Text className="font-sans-medium text-[14px] text-saldio-muted dark:text-saldio-dark-muted">Batalkan</Text>
            </Pressable>
          </View>
        </>
      )}

      {/* Langkah 3 — tinjau */}
      {step === 3 && (
        <>
          <StepBar step={3} />
          <Text className="font-sans text-[13.5px] text-saldio-muted dark:text-saldio-dark-muted">
            {selectedCount} dipilih dari {rows.length} hasil ekstraksi · ketuk untuk memilih
          </Text>
          {duplicateCount > 0 ? (
            <Note className="mt-2">
              {duplicateCount} transaksi sudah ada di dompet ini (tanggal, nominal, dan arah sama persis) sehingga tidak
              dipilih. Ketuk barisnya bila tetap ingin mengimpor.
            </Note>
          ) : null}
          <ListGroup flush inset={54} className="mt-3">
            {rows.map((r) => {
              const cat = categoryByKey(r.category, data.customCategories);
              return (
                <Pressable
                  key={r.key}
                  onPress={() => toggleRow(r.key)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: r.selected }}
                  className="flex-row items-start gap-3 px-5 py-3 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
                >
                  <View
                    className={`mt-0.5 h-[20px] w-[20px] items-center justify-center rounded-[5px] ${
                      r.selected
                        ? "bg-saldio-blue dark:bg-saldio-dark-blue"
                        : "border-[1.5px] border-saldio-muted/50 dark:border-saldio-dark-muted/50"
                    }`}
                  >
                    {r.selected ? <Ionicons name="checkmark" size={14} color={isDark ? "#0B0C0D" : "#FFFFFF"} /> : null}
                  </View>
                  <View className="flex-1" style={!r.selected ? { opacity: 0.6 } : undefined}>
                    <View className="flex-row items-baseline gap-2">
                      <Text numberOfLines={1} className="flex-1 font-sans-medium text-[15px] text-saldio-ink dark:text-saldio-dark-ink">
                        {r.description}
                      </Text>
                      <Text
                        style={TABULAR}
                        className={`font-sans-medium text-[15px] ${
                          r.direction === "in" ? "text-saldio-green dark:text-saldio-dark-green" : "text-saldio-ink dark:text-saldio-dark-ink"
                        }`}
                      >
                        {r.direction === "in" ? "+" : "−"}
                        {formatRupiah(r.amount).replace(/^Rp\s?/, "")}
                      </Text>
                    </View>
                    <View className="mt-1 flex-row items-center gap-1.5">
                      <Text className="font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                        {formatShortDate(r.date)} ·
                      </Text>
                      {r.match ? (
                        <View className="flex-1 flex-row items-center gap-1">
                          <Ionicons name="copy-outline" size={12} color={muted} />
                          <Text numberOfLines={1} className="flex-1 font-sans text-[13px] text-saldio-muted dark:text-saldio-dark-muted">
                            {r.match.kind === "imported"
                              ? "Sudah diimpor sebelumnya"
                              : `Sama dengan catatan "${
                                  r.match.existing.note || categoryByKey(r.match.existing.category ?? "Lainnya").label
                                }"`}
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => setEditingKey(r.key)}
                          hitSlop={8}
                          accessibilityLabel={`Ganti kategori ${cat.label}`}
                          className="flex-row items-center gap-0.5 active:opacity-60"
                        >
                          <Text className="font-sans-medium text-[13px] text-saldio-blue dark:text-saldio-dark-blue">{cat.label}</Text>
                          <Ionicons name="chevron-down" size={12} color={blue} />
                        </Pressable>
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </ListGroup>
        </>
      )}

      {/* Langkah 4 — selesai */}
      {step === 4 && (
        <>
          <StepBar step={4} />
          <View className="pt-8">
            <Ionicons name="checkmark-circle" size={40} color={green} />
            <Text className="mt-4 font-sans-semibold text-[22px] text-saldio-ink dark:text-saldio-dark-ink">
              {imported.count} transaksi diimpor
            </Text>
            <Text className="mt-1 font-sans text-[14px] leading-5 text-saldio-muted dark:text-saldio-dark-muted">
              Ditambahkan ke {wallet.name}.
              {imported.skipped > 0 ? ` ${imported.skipped} transaksi dilewati.` : ""}
            </Text>

            <View className="mt-6 border-t border-saldio-border dark:border-saldio-dark-border">
              <View className="flex-row justify-between py-3">
                <Text className="font-sans text-[14.5px] text-saldio-soft dark:text-saldio-dark-soft">Pemasukan</Text>
                <Text style={TABULAR} className="font-sans-medium text-[14.5px] text-saldio-green dark:text-saldio-dark-green">
                  {formatSignedRupiah(imported.inflow)}
                </Text>
              </View>
              <View className="flex-row justify-between border-t border-saldio-border py-3 dark:border-saldio-dark-border">
                <Text className="font-sans text-[14.5px] text-saldio-soft dark:text-saldio-dark-soft">Pengeluaran</Text>
                <Text style={TABULAR} className="font-sans-medium text-[14.5px] text-saldio-ink dark:text-saldio-dark-ink">
                  {formatSignedRupiah(-imported.outflow).replace("-", "−")}
                </Text>
              </View>
              <View className="flex-row justify-between border-t border-saldio-border py-3 dark:border-saldio-dark-border">
                <Text className="font-sans-semibold text-[14.5px] text-saldio-ink dark:text-saldio-dark-ink">Saldo kini</Text>
                <Text style={TABULAR} className="font-sans-semibold text-[14.5px] text-saldio-ink dark:text-saldio-dark-ink">
                  {formatRupiah(walletBalance(data, wallet))}
                </Text>
              </View>
            </View>

            <View className="mt-8">
              <PrimaryButton label="Lihat Dompet" onPress={() => navigation.goBack()} />
            </View>
            <View className="mt-5 flex-row justify-center gap-8">
              <Pressable onPress={reset} className="active:opacity-70">
                <Text className="font-sans-semibold text-[14px] text-saldio-blue dark:text-saldio-dark-blue">Impor PDF lain</Text>
              </Pressable>
              {lastBatchId ? (
                <Pressable
                  onPress={() =>
                    confirm({
                      title: "Batalkan impor ini?",
                      message: `${imported.count} transaksi yang baru diimpor akan dihapus permanen.`,
                      confirmLabel: "Batalkan",
                      onConfirm: () => {
                        deleteTransactionsByBatch(lastBatchId);
                        setLastBatchId(null);
                        reset();
                      },
                    })
                  }
                  className="active:opacity-70"
                >
                  <Text className="font-sans-semibold text-[14px] text-saldio-red dark:text-saldio-dark-red">Batalkan impor</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </>
      )}

      {/* Lembar ganti kategori */}
      <Modal
        visible={editingKey !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingKey(null)}
      >
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setEditingKey(null)}>
          <Pressable onPress={() => {}} className="max-h-[75%] rounded-t-2xl bg-white pb-6 pt-4 dark:bg-saldio-dark-card">
            <Text className="mb-2 px-5 font-sans-semibold text-[16px] text-saldio-ink dark:text-saldio-dark-ink">
              Pilih kategori
            </Text>
            <ScrollView>
              {allCategories(data.customCategories ?? [])
                .filter((c) => c.key !== "Emas" && (c.kind === "both" || c.kind === (editingDirection === "in" ? "income" : "expense")))
                .map((c) => (
                <Pressable
                  key={c.key}
                  onPress={() => {
                    setRows((prev) => prev.map((x) => (x.key === editingKey ? { ...x, category: c.key } : x)));
                    setEditingKey(null);
                  }}
                  className="min-h-[52px] flex-row items-center gap-3.5 px-5 active:bg-saldio-bg dark:active:bg-saldio-dark-bg"
                >
                  <CategoryIcon category={c.key} size={34} tinted />
                  <Text className="font-sans text-[15px] text-saldio-ink dark:text-saldio-dark-ink">{c.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
