import React, { useMemo, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { TrendLine } from "./charts/TrendLine";
import {
  formatCompactRupiah,
  formatMonthLabel,
  formatRupiah,
  monthShortLabel,
  monthShortLabelWithYear,
} from "../lib/format";
import { monthsOfHistory, netWorthTrend, type NetWorthPoint } from "../lib/balances";
import type { AppData } from "../lib/types";

type Series = "value" | "liquid" | "gold";
/** Jumlah bulan, atau 0 = sejak data pertama. */
type Period = 3 | 6 | 12 | 24 | 0;

const PERIODS: { key: Period; label: string }[] = [
  { key: 3, label: "3B" },
  { key: 6, label: "6B" },
  { key: 12, label: "1T" },
  { key: 24, label: "2T" },
  { key: 0, label: "Semua" },
];

const SERIES: { key: Series; label: string; color: string }[] = [
  { key: "value", label: "Total", color: "#7C5CF6" },
  { key: "liquid", label: "Likuid", color: "#0EA5E9" },
  { key: "gold", label: "Emas", color: "#D4A017" },
];

const PREF_KEY = "saldio-trend-pref";
const MAX_MONTHS = 60;

interface Pref {
  period: Period;
  series: Series;
}

function loadPref(): Pref {
  const fallback: Pref = { period: 6, series: "value" };
  if (Platform.OS !== "web" || typeof window === "undefined") return fallback;
  try {
    const raw = JSON.parse(localStorage.getItem(PREF_KEY) ?? "null");
    const period = PERIODS.some((p) => p.key === raw?.period) ? raw.period : fallback.period;
    const series = SERIES.some((s) => s.key === raw?.series) ? raw.series : fallback.series;
    return { period, series };
  } catch {
    return fallback;
  }
}

function savePref(pref: Pref) {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(pref));
  } catch {}
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      hitSlop={4}
      className={`rounded-full px-2.5 py-1 active:opacity-70 ${
        active ? "bg-saldio-ink dark:bg-saldio-dark-ink" : "bg-transparent"
      }`}
    >
      <Text
        className={`font-sans-semibold text-xs ${
          active ? "text-white dark:text-saldio-dark-bg" : "text-saldio-muted dark:text-saldio-dark-muted"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Kartu tren kekayaan bersih: pilih periode & komponen, ringkasan perubahan, grafik interaktif. */
export function NetWorthTrendCard({ data }: { data: AppData }) {
  const [pref, setPref] = useState<Pref>(loadPref);
  const update = (patch: Partial<Pref>) => {
    const next = { ...pref, ...patch };
    setPref(next);
    savePref(next);
  };

  const hasGold = data.wallets.some((w) => w.type === "gold");
  const series = hasGold ? pref.series : "value";
  const meta = SERIES.find((s) => s.key === series)!;

  const months = pref.period === 0 ? Math.min(monthsOfHistory(data), MAX_MONTHS) : pref.period;
  const trend: NetWorthPoint[] = useMemo(() => netWorthTrend(data, months), [data, months]);

  const values = trend.map((t) => t[series]);
  const first = values[0] ?? 0;
  const last = values[values.length - 1] ?? 0;
  const delta = last - first;
  const pctChange = first !== 0 ? (delta / Math.abs(first)) * 100 : null;
  const up = delta >= 0;

  const labelFn = months > 12 ? monthShortLabelWithYear : monthShortLabel;

  return (
    <View className="mt-4 rounded-2xl bg-white dark:bg-saldio-dark-card p-3.5">
      <View className="flex-row items-center justify-between">
        <Text className="font-sans-bold text-base text-saldio-ink dark:text-saldio-dark-ink">Tren kekayaan</Text>
        <View className="flex-row rounded-full bg-saldio-bg dark:bg-saldio-dark-bg p-0.5">
          {PERIODS.map((p) => (
            <Chip key={p.key} label={p.label} active={pref.period === p.key} onPress={() => update({ period: p.key })} />
          ))}
        </View>
      </View>

      {hasGold && (
        <View className="mt-2 flex-row gap-1">
          {SERIES.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => update({ series: s.key })}
              accessibilityRole="button"
              accessibilityState={{ selected: series === s.key }}
              className={`flex-row items-center gap-1.5 rounded-full border px-2.5 py-1 active:opacity-70 ${
                series === s.key
                  ? "border-saldio-ink dark:border-saldio-dark-ink"
                  : "border-saldio-border dark:border-saldio-dark-border"
              }`}
            >
              <View className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              <Text className="font-sans-medium text-xs text-saldio-ink dark:text-saldio-dark-ink">{s.label}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View className="mt-3">
        <Text className="font-mono-semibold text-xl text-saldio-ink dark:text-saldio-dark-ink">{formatRupiah(last)}</Text>
        <Text className={`mt-0.5 font-sans-medium text-xs ${up ? "text-saldio-green dark:text-saldio-dark-green" : "text-saldio-red dark:text-saldio-dark-red"}`}>
          {up ? "▲" : "▼"} <Text className="font-mono-medium">{formatRupiah(Math.abs(delta))}</Text>
          {pctChange !== null ? ` (${up ? "+" : "−"}${Math.abs(pctChange).toFixed(1).replace(".", ",")}%)` : ""}
          <Text className="text-saldio-muted dark:text-saldio-dark-muted"> sejak {formatMonthLabel(trend[0]?.yearMonth ?? "")}</Text>
        </Text>
      </View>

      <View className="mt-3">
        <TrendLine
          values={values}
          labels={trend.map((t) => labelFn(t.yearMonth))}
          tooltipLabels={trend.map((t) => formatMonthLabel(t.yearMonth))}
          height={160}
          color={meta.color}
          formatAxis={formatCompactRupiah}
          formatValue={formatRupiah}
        />
      </View>
      <Text className="mt-2 font-sans text-[11px] text-saldio-muted dark:text-saldio-dark-muted">
        Nilai akhir tiap bulan · sentuh/geser grafik untuk detail
      </Text>
    </View>
  );
}
