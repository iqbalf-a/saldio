import React, { useEffect, useRef, useState } from "react";
import { Animated, View, type LayoutChangeEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERO_SHADOW } from "../lib/ui";

interface Props {
  /** Judul layar — tetap di atas, tidak ikut scroll. */
  title: React.ReactNode;
  /** Warna gradasi kartu hero. */
  heroColors: readonly [string, string, ...string[]];
  /** Bagian kartu hero yang selalu terlihat (label + total). */
  heroTop: React.ReactNode;
  /** Bagian kartu hero yang terlipat saat layar di-scroll (rincian). */
  heroBottom: React.ReactNode;
  children: React.ReactNode;
  /** Ruang kosong di bawah konten (mis. agar baris terakhir tidak tertutup tombol +). */
  bottomInset?: number;
}

/**
 * Layar dengan judul + kartu hero yang menempel di atas. Saat di-scroll,
 * rincian kartu hero terlipat sehingga kartu jadi pendek dan konten
 * di bawahnya mendapat ruang lebih.
 */
export function CollapsingHeaderScreen({ title, heroColors, heroTop, heroBottom, children, bottomInset = 24 }: Props) {
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const offset = useRef(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [bottomHeight, setBottomHeight] = useState(0);

  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      offset.current = value;
    });
    return () => scrollY.removeListener(id);
  }, [scrollY]);

  // Tinggi header penuh diukur hanya saat belum di-scroll, supaya padding
  // konten tidak ikut berubah ketika kartu sedang terlipat.
  const onHeaderLayout = (e: LayoutChangeEvent) => {
    if (offset.current <= 0) setHeaderHeight(e.nativeEvent.layout.height);
  };
  const onBottomLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && Math.abs(h - bottomHeight) > 0.5) setBottomHeight(h);
  };

  const range = Math.max(bottomHeight, 1);
  const bottomStyle =
    bottomHeight > 0
      ? {
          height: scrollY.interpolate({ inputRange: [0, range], outputRange: [bottomHeight, 0], extrapolate: "clamp" }),
          opacity: scrollY.interpolate({ inputRange: [0, range * 0.6], outputRange: [1, 0], extrapolate: "clamp" }),
        }
      : null;

  return (
    <View className="flex-1 bg-saldio-bg dark:bg-saldio-dark-bg">
      <Animated.ScrollView
        // className tidak diterapkan ke Animated.ScrollView, jadi jarak pakai style (px-5 = 17px).
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: headerHeight + 16, paddingBottom: bottomInset, paddingHorizontal: 17 }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </Animated.ScrollView>

      <View
        pointerEvents="box-none"
        onLayout={onHeaderLayout}
        className="absolute left-0 right-0 top-0 bg-saldio-bg px-5 pb-1 dark:bg-saldio-dark-bg"
        style={{ paddingTop: insets.top + 14 }}
      >
        {title}
        <LinearGradient
          colors={heroColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1.2, y: 1.2 }}
          style={{ borderRadius: 24, padding: 20, ...HERO_SHADOW }}
        >
          {heroTop}
          <Animated.View style={[{ overflow: "hidden" }, bottomStyle]}>
            <View
              onLayout={onBottomLayout}
              style={bottomHeight > 0 ? { position: "absolute", left: 0, right: 0, top: 0 } : undefined}
            >
              {heroBottom}
            </View>
          </Animated.View>
        </LinearGradient>
      </View>
    </View>
  );
}
