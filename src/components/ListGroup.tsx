import React from "react";
import { View, type ViewStyle } from "react-native";

interface Props {
  children: React.ReactNode;
  /**
   * Jarak garis pemisah dari tepi kiri (px), biasanya sejajar awal teks
   * sesudah ikon. 0 = garis penuh.
   */
  inset?: number;
  className?: string;
  style?: ViewStyle;
  /**
   * Rata penuh selebar layar (tanpa sudut membulat) untuk halaman
   * berlatar putih; batalkan padding horizontal layar (px-5).
   */
  flush?: boolean;
}

/** Ratakan anak (termasuk isi Fragment) dan buang null/false. */
function flattenRows(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((c) =>
    React.isValidElement(c) && c.type === React.Fragment
      ? flattenRows((c.props as { children?: React.ReactNode }).children)
      : [c]
  );
}

/**
 * Satu kartu untuk sekelompok baris, dipisah garis tipis — pengganti
 * kotak terpisah per item supaya list lebih rapat dan mudah dipindai.
 */
export function ListGroup({ children, inset = 0, className = "", style, flush = false }: Props) {
  const rows = flattenRows(children);
  return (
    <View
      className={`overflow-hidden bg-white dark:bg-saldio-dark-card ${flush ? "-mx-5" : "rounded-2xl"} ${className}`}
      style={style}
    >
      {rows.map((row, i) => (
        <React.Fragment key={React.isValidElement(row) && row.key != null ? row.key : i}>
          {i > 0 ? (
            <View className="h-px bg-saldio-border dark:bg-saldio-dark-border" style={{ marginLeft: inset }} />
          ) : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
}
