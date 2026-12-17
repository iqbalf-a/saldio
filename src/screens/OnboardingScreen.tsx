import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useDarkColor } from "../lib/darkColors";
import { Ionicons } from "@expo/vector-icons";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { Screen } from "../components/Screen";
import { PrimaryButton } from "../components/PrimaryButton";
import { GOOGLE_OAUTH } from "../lib/config";
import { buildDemoData } from "../lib/demoData";
import { useAppData } from "../state/AppDataContext";
import { useAuth } from "../state/AuthContext";

WebBrowser.maybeCompleteAuthSession();

export function OnboardingScreen() {
  const { signIn, signInOffline, signInGuest } = useAuth();
  const { replaceAll } = useAppData();
  const blue = useDarkColor("blue");

  const enterGuestMode = () => {
    replaceAll(buildDemoData());
    signInGuest();
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_OAUTH.webClientId,
    androidClientId: GOOGLE_OAUTH.androidClientId,
    scopes: GOOGLE_OAUTH.scopes,
  });

  useEffect(() => {
    (async () => {
      if (response?.type !== "success" || !response.authentication?.accessToken) {
        if (response?.type === "error") setError("Login Google gagal. Coba lagi.");
        return;
      }
      const token = response.authentication.accessToken;
      try {
        const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const info = await res.json();
        await signIn({ name: info.name ?? "Pengguna", email: info.email ?? "", picture: info.picture }, token);
      } catch {
        setError("Gagal mengambil profil Google.");
      } finally {
        setBusy(false);
      }
    })();
  }, [response, signIn]);

  return (
    <Screen surface scroll={false}>
      <View className="flex-1 justify-center">
        <View className="mb-8">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-saldio-sky dark:bg-saldio-dark-sky">
            <Ionicons name="wallet-outline" size={28} color={blue} />
          </View>
          <Text className="mt-5 font-sans-bold text-[32px] leading-[38px] text-saldio-ink dark:text-saldio-dark-ink">Saldio</Text>
          <Text className="mt-2 font-sans text-[15px] leading-6 text-saldio-soft dark:text-saldio-dark-soft">
            Catat semua dompet, rekening bank, dan emasmu di satu tempat. Data tersimpan di Google
            Drive milikmu — Saldio tidak punya server sendiri.
          </Text>
        </View>

        <View className="gap-3">
          <View className="flex-row items-start gap-3 rounded-xl border border-saldio-border p-4 dark:border-saldio-dark-border">
            <Ionicons name="document-text-outline" size={20} color={blue} />
            <Text className="flex-1 font-sans text-sm leading-5 text-saldio-soft dark:text-saldio-dark-soft">
              Impor mutasi PDF dari BCA, Mandiri, dan Bank Jago — diproses di perangkatmu.
            </Text>
          </View>
          <View className="flex-row items-start gap-3 rounded-xl border border-saldio-border p-4 dark:border-saldio-dark-border">
            <Ionicons name="shield-checkmark-outline" size={20} color={blue} />
            <Text className="flex-1 font-sans text-sm leading-5 text-saldio-soft dark:text-saldio-dark-soft">
              Login dengan Google agar datamu ikut ke mana pun, tersimpan aman di Drive-mu sendiri.
            </Text>
          </View>
        </View>
      </View>

      <View className="pb-6">
        {error ? (
          <Text className="mb-3 text-center font-sans text-sm text-saldio-red dark:text-saldio-dark-red">{error}</Text>
        ) : null}
        <PrimaryButton
          label="Masuk dengan Google"
          loading={busy}
          disabled={!request}
          onPress={() => {
            setError(null);
            setBusy(true);
            promptAsync().finally(() => setBusy(false));
          }}
        />
        <Pressable
          onPress={enterGuestMode}
          className="mt-3 h-12 flex-row items-center justify-center gap-2 rounded-[10px] border border-saldio-border active:opacity-80 dark:border-saldio-dark-border"
        >
          <Ionicons name="eye-outline" size={17} color={blue} />
          <Text className="font-sans-semibold text-[15px] text-saldio-blue dark:text-saldio-dark-blue">
            Lihat Mode Tamu (data contoh)
          </Text>
        </Pressable>
        <Pressable onPress={signInOffline} className="mt-4 items-center active:opacity-70">
          <Text className="font-sans-medium text-sm text-saldio-soft dark:text-saldio-dark-soft">
            Coba dulu tanpa akun (data hanya di perangkat ini)
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}
