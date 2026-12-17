import React from "react";
import Svg, { Line, Path } from "react-native-svg";
import { useDarkColor } from "../../lib/darkColors";

/**
 * Grafik garis mini tanpa sumbu: hijau bila naik, merah bila turun, abu bila
 * datar. Garis putus-putus = nilai awal sebagai pembanding.
 */
export function Sparkline({ values, width = 56, height = 28 }: { values: number[]; width?: number; height?: number }) {
  const green = useDarkColor("green");
  const red = useDarkColor("red");
  const muted = useDarkColor("muted");
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const flat = max === min;
  const pad = 2;
  const x = (i: number) => (i / (values.length - 1)) * width;
  const y = (v: number) => (flat ? height / 2 : pad + (1 - (v - min) / (max - min)) * (height - pad * 2));
  const d = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const first = values[0];
  const last = values[values.length - 1];
  const color = last > first ? green : last < first ? red : muted;
  return (
    <Svg width={width} height={height}>
      {!flat ? (
        <Line x1={0} x2={width} y1={y(first)} y2={y(first)} stroke={muted} strokeWidth={1} strokeDasharray="2 3" opacity={0.6} />
      ) : null}
      <Path d={d} stroke={color} strokeWidth={1.4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
