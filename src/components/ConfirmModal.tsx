import React, { createContext, useCallback, useContext, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ConfirmState {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

interface ConfirmContextValue {
  confirm: (opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }) => void;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ConfirmState>({
    visible: false,
    title: "",
    message: "",
    confirmLabel: "Hapus",
    onConfirm: () => {},
  });

  const confirm = useCallback(
    (opts: {
      title: string;
      message: string;
      confirmLabel?: string;
      onConfirm: () => void;
    }) => {
      setState({
        visible: true,
        title: opts.title,
        message: opts.message,
        confirmLabel: opts.confirmLabel ?? "Hapus",
        onConfirm: opts.onConfirm,
      });
    },
    []
  );

  const close = () => setState((s) => ({ ...s, visible: false }));

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <ConfirmModal
        visible={state.visible}
        title={state.title}
        message={state.message}
        confirmLabel={state.confirmLabel}
        onConfirm={() => {
          close();
          state.onConfirm();
        }}
        onCancel={close}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue["confirm"] {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm harus dipakai di dalam ConfirmProvider");
  return ctx.confirm;
}

function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        className="flex-1 items-center justify-center bg-black/40 px-8"
        onPress={onCancel}
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <Pressable className="w-full max-w-[360px] rounded-2xl bg-white p-5 dark:bg-saldio-dark-card" onPress={() => {}}>
          <Text className="font-sans-semibold text-[17px] text-saldio-ink dark:text-saldio-dark-ink">{title}</Text>
          <Text className="mt-2 font-sans text-[14px] leading-5 text-saldio-soft dark:text-saldio-dark-soft">{message}</Text>

          <View className="mt-6 flex-row gap-3">
            <Pressable
              onPress={onCancel}
              className="h-11 flex-1 items-center justify-center rounded-[10px] border border-saldio-border active:opacity-80 dark:border-saldio-dark-border"
            >
              <Text className="font-sans-semibold text-[15px] text-saldio-soft dark:text-saldio-dark-soft">Batal</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              className="h-11 flex-1 items-center justify-center rounded-[10px] bg-saldio-red active:opacity-80 dark:bg-saldio-dark-red"
            >
              <Text className="font-sans-semibold text-[15px] text-white dark:text-saldio-dark-bg">{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
