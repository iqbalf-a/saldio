import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface ToastOptions {
  message: string;
  /** Tombol aksi opsional, mis. "Urungkan" */
  actionLabel?: string;
  onAction?: () => void;
  icon?: string;
  /** Lama tampil (ms). Default 4000 bila ada aksi, 2200 bila tidak. */
  duration?: number;
}

type ShowToast = (opts: ToastOptions) => void;

const ToastContext = createContext<ShowToast>(() => {});
/** True selama toast tampil — dipakai tombol mengambang (FAB) untuk bergeser naik. */
const ToastVisibleContext = createContext(false);

/** Tinggi tab bar (lihat MainTabs) — toast muncul tepat di atasnya. */
const TAB_BAR_HEIGHT = 66;

/**
 * Notifikasi singkat di bagian bawah layar (snackbar). Satu toast sekaligus;
 * toast baru menggantikan yang lama.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(anim, { toValue: 0, duration: 160, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setToast(null);
    });
  }, [anim]);

  const show = useCallback<ShowToast>(
    (opts) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ ...opts, key: Date.now() });
      anim.setValue(0);
      Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      timer.current = setTimeout(hide, opts.duration ?? (opts.actionLabel ? 4000 : 2200));
    },
    [anim, hide]
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      <ToastVisibleContext.Provider value={toast !== null}>{children}</ToastVisibleContext.Provider>
      {toast ? (
        <Animated.View
          key={toast.key}
          pointerEvents="box-none"
          style={{
            position: "absolute",
            left: 14,
            right: 14,
            bottom: TAB_BAR_HEIGHT + insets.bottom + 12,
            opacity: anim,
            transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
          }}
        >
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            className="flex-row items-center gap-2.5 rounded-2xl bg-saldio-ink px-4 py-3 dark:bg-saldio-dark-card"
            style={{ shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
          >
            {toast.icon ? (
              <Ionicons
                name={toast.icon as never}
                size={16}
                color={toast.icon.startsWith("checkmark") ? "#7EE2A8" : "rgba(255,255,255,0.75)"}
              />
            ) : null}
            <Text className="flex-1 font-sans-medium text-sm text-white">{toast.message}</Text>
            {toast.actionLabel ? (
              <Pressable
                hitSlop={10}
                onPress={() => {
                  toast.onAction?.();
                  hide();
                }}
                className="active:opacity-70"
              >
                <Text className="font-sans-bold text-sm text-[#8FA0FF]">{toast.actionLabel}</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  return useContext(ToastContext);
}

/** Jarak tambahan agar elemen mengambang di atas tab bar tidak tertutup toast. */
export const TOAST_CLEARANCE = 64;

export function useToastVisible(): boolean {
  return useContext(ToastVisibleContext);
}
