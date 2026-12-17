import React, { useId, useState } from "react";
import { Text, View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { niceScale } from "../../lib/chartScale";
import { useDarkColor } from "../../lib/darkColors";

interface Props {
  values: number[];
  labels?: string[];
  /** Label lengkap untuk tooltip (mis. "Jul 2026"); default memakai `labels`. */
  tooltipLabels?: string[];
  height?: number;
  color?: string;
  /** Isi gradasi di bawah garis */
  fill?: boolean;
  /**
   * Format angka di sumbu Y (ringkas, mis. "8,5jt"). Bila diisi, grafik
   * menampilkan sumbu Y + garis bantu dengan skala bulat.
   */
  formatAxis?: (v: number) => string;
  /**
   * Format angka di tooltip (lengkap, mis. "Rp8.512.000"). Bila diisi,
   * grafik bisa disentuh/digeser untuk melihat nilai tiap titik.
   */
  formatValue?: (v: number) => string;
}

/** Maks label yang ditampilkan berjejer — lebih dari ini akan berdesakan/tumpang tindih. */
const MAX_VISIBLE_LABELS = 6;
/** Tampilkan titik data bila jumlahnya sedikit; di atas ini garis jadi ramai. */
const MAX_DOTS = 13;
const AXIS_WIDTH = 40;
const TOOLTIP_WIDTH = 128;

/** Sisakan ~MAX_VISIBLE_LABELS label yang tersebar merata (selalu memuat label
 * pertama & terakhir), sisanya diganti string kosong — supaya jumlah/urutan
 * elemen (dan karenanya perataan flex justify-between) tetap sama dengan titik
 * data, hanya teksnya yang disembunyikan. */
function thinLabels(labels: string[]): string[] {
  if (labels.length <= MAX_VISIBLE_LABELS) return labels;
  const step = (labels.length - 1) / (MAX_VISIBLE_LABELS - 1);
  const keep = new Set(
    Array.from({ length: MAX_VISIBLE_LABELS }, (_, i) => Math.round(i * step))
  );
  return labels.map((l, i) => (keep.has(i) ? l : ""));
}

/** Line chart tren (kekayaan / harga emas) dengan react-native-svg. */
export function TrendLine({
  values,
  labels,
  tooltipLabels,
  height = 110,
  color = "#7C5CF6",
  fill = true,
  formatAxis,
  formatValue,
}: Props) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const gradientId = `trendFill${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const muted = useDarkColor("muted");
  const border = useDarkColor("border");
  const card = useDarkColor("card");
  const ink = useDarkColor("ink");

  const withAxis = !!formatAxis;
  const interactive = !!formatValue && values.length > 1;
  const axisW = withAxis ? AXIS_WIDTH : 0;
  const plotW = Math.max(0, width - axisW);
  const pad = 6;
  const chartH = height - pad * 2;

  // Dengan sumbu: skala bulat yang juga dipakai garis bantu. Tanpa sumbu:
  // rentang data mentah (perilaku lama, mis. grafik harga emas).
  const scale = withAxis ? niceScale(values) : null;
  const min = scale ? scale.min : Math.min(...values);
  const max = scale ? scale.max : Math.max(...values);
  const range = max - min || 1;
  const yOf = (v: number) => pad + (1 - (v - min) / range) * chartH;

  const points =
    plotW > 0 && values.length > 1
      ? values.map((v, i) => ({
          x: pad + (i / (values.length - 1)) * (plotW - pad * 2),
          y: yOf(v),
        }))
      : [];

  // Kurva halus dengan segmen bezier antar titik (titik kontrol horizontal,
  // jadi kurva tidak pernah melampaui nilai sebenarnya)
  let d = "";
  if (points.length > 1) {
    d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cx = (prev.x + curr.x) / 2;
      d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
    }
  }
  const areaD =
    d && points.length > 1
      ? `${d} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`
      : "";

  const pickIndex = (e: GestureResponderEvent) => {
    if (points.length < 2) return;
    const x = e.nativeEvent.locationX;
    let best = 0;
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(points[i].x - x) < Math.abs(points[best].x - x)) best = i;
    }
    setSelected(best);
  };

  const active = selected !== null && points[selected] ? selected : null;
  const tipLabels = tooltipLabels ?? labels;
  const showDots = points.length <= MAX_DOTS;

  return (
    <View>
      <View
        style={{ height, flexDirection: "row" }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {withAxis && scale ? (
          <View style={{ width: axisW, height }}>
            {scale.ticks.map((t) => (
              <Text
                key={t}
                className="font-sans text-[10px]"
                style={{ position: "absolute", right: 6, top: yOf(t) - 7, color: muted }}
                numberOfLines={1}
              >
                {formatAxis!(t)}
              </Text>
            ))}
          </View>
        ) : null}

        <View
          style={{ width: plotW, height }}
          onStartShouldSetResponder={() => interactive}
          onMoveShouldSetResponder={() => interactive}
          onResponderGrant={pickIndex}
          onResponderMove={pickIndex}
          accessibilityRole={interactive ? "adjustable" : undefined}
          accessibilityLabel={
            interactive && formatValue
              ? `Grafik tren, ${values.length} titik. Terakhir ${formatValue(values[values.length - 1])}`
              : undefined
          }
        >
          {plotW > 0 && d ? (
            <Svg width={plotW} height={height}>
              <Defs>
                <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={color} stopOpacity={0.22} />
                  <Stop offset="1" stopColor={color} stopOpacity={0.02} />
                </LinearGradient>
              </Defs>
              {scale
                ? scale.ticks.map((t) => (
                    <Line
                      key={t}
                      x1={0}
                      x2={plotW}
                      y1={yOf(t)}
                      y2={yOf(t)}
                      stroke={border}
                      strokeWidth={1}
                      strokeDasharray={t === 0 ? undefined : "3 4"}
                    />
                  ))
                : null}
              {fill && areaD ? <Path d={areaD} fill={`url(#${gradientId})`} /> : null}
              <Path d={d} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
              {showDots
                ? points.map((p, i) => (
                    <Circle key={i} cx={p.x} cy={p.y} r={2.5} fill={card} stroke={color} strokeWidth={1.5} />
                  ))
                : null}
              {active !== null ? (
                <>
                  <Line
                    x1={points[active].x}
                    x2={points[active].x}
                    y1={0}
                    y2={height}
                    stroke={muted}
                    strokeWidth={1}
                    strokeDasharray="2 3"
                  />
                  <Circle cx={points[active].x} cy={points[active].y} r={5} fill={color} stroke={card} strokeWidth={2} />
                </>
              ) : (
                // Tanpa sentuhan: tandai titik terakhir (nilai saat ini)
                points.length > 0 && (
                  <Circle
                    cx={points[points.length - 1].x}
                    cy={points[points.length - 1].y}
                    r={4}
                    fill={color}
                    stroke={card}
                    strokeWidth={2}
                  />
                )
              )}
            </Svg>
          ) : null}

          {active !== null && formatValue ? (
            <View
              pointerEvents="none"
              className="rounded-lg px-2 py-1"
              style={{
                position: "absolute",
                top: 0,
                width: TOOLTIP_WIDTH,
                left: Math.min(Math.max(points[active].x - TOOLTIP_WIDTH / 2, 0), plotW - TOOLTIP_WIDTH),
                backgroundColor: ink,
              }}
            >
              <Text className="font-sans text-[10px]" style={{ color: card, opacity: 0.75 }} numberOfLines={1}>
                {tipLabels?.[active] ?? ""}
              </Text>
              <Text className="font-sans-semibold text-xs" style={{ color: card }} numberOfLines={1}>
                {formatValue(values[active])}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      {labels && labels.length > 1 ? (
        <View className="mt-1 flex-row justify-between" style={{ marginLeft: axisW }}>
          {thinLabels(labels).map((l, i) => (
            <Text key={i} className="font-sans text-[11px] text-saldio-muted dark:text-saldio-dark-muted">
              {l}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
