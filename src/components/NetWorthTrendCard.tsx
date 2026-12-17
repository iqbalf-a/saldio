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
import { FilterChip, SectionHeader, TABULAR } from "./Section";
import { useDarkColor } from "../lib/darkColors";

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

const SERIES: { key: Series; label: string }[] = [
  { key: "value", label: "Total" },
  { key: "liquid", label: "Likuid" },
  { key: "gold", label: "Emas" },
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

/** Bagian tren kekayaan bersih: pilih komponen & periode, ringkasan perubahan, grafik interaktif. */
export function NetWorthTrendCard({ data }: { data: AppData }) {
  const [pref, setPref] = useState<Pref>(loadPref);
  const update = (patch: Partial<Pref>) => {
    const next = { ...pref, ...patch };
    setPref(next);
    savePref(next);
  };

  const hasGold = data.wallets.some((w) => w.type === "gold");
  const series = hasGold ? pref.series : "value";
  const blue = useDarkColor("blue");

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
    <View>
      <SectionHeader title="Tren kekayaan" />
      {hasGold ? (
        <View className="-mx-5 flex-row gap-6 border-b border-saldio-border px-5 dark:border-saldio-dark-border">
          {SERIES.map((s) => {
            const active = series === s.key;
            return (
              <Pressable
                key={s.key}
                onPress={() => update({ series: s.key })}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                hitSlop={6}
                className={`pb-2.5 pt-1 ${active ? "border-b-2 border-saldio-blue dark:border-saldio-dark-blue" : ""}`}
                style={{ marginBottom: -1 }}
              >
                <Text
                  className={`font-sans-medium text-[14px] ${
                    active ? "text-saldio-ink dark:text-saldio-dark-ink" : "text-saldio-muted dark:text-saldio-dark-muted"
                  }`}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View className="mt-3.5">
        <Text style={TABULAR} className="font-sans-semibold text-[20px] text-saldio-ink dark:text-saldio-dark-ink">
          {formatRupiah(last)}
        </Text>
        <Text
          style={TABULAR}
          className={`mt-0.5 font-sans-medium text-[13.5px] ${
            up ? "text-saldio-green dark:text-saldio-dark-green" : "text-saldio-red dark:text-saldio-dark-red"
          }`}
        >
          {up ? "▲" : "▼"} {formatRupiah(Math.abs(delta)).replace("Rp", "")}
          {pctChange !== null ? ` (${up ? "+" : "−"}${Math.abs(pctChange).toFixed(1).replace(".", ",")}%)` : ""}
          <Text className="font-sans text-saldio-muted dark:text-saldio-dark-muted"> sejak {formatMonthLabel(trend[0]?.yearMonth ?? "")}</Text>
        </Text>
      </View>

      <View className="mt-3">
        <TrendLine
          values={values}
          labels={trend.map((t) => labelFn(t.yearMonth))}
          tooltipLabels={trend.map((t) => formatMonthLabel(t.yearMonth))}
          height={150}
          color={blue}
          formatAxis={formatCompactRupiah}
          formatValue={formatRupiah}
        />
      </View>
      <View className="mt-3 flex-row flex-wrap gap-2">
        {PERIODS.map((p) => (
          <FilterChip
            key={p.key}
            label={p.label}
            active={pref.period === p.key}
            onPress={() => update({ period: p.key })}
            accessibilityLabel={`Periode ${p.label}`}
          />
        ))}
      </View>
    </View>
  );
}
