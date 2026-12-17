import * as Haptics from "expo-haptics";

/**
 * Getaran halus sebagai umpan balik aksi. Tidak pernah melempar error:
 * perangkat/browser tanpa dukungan getar cukup diam saja.
 */
function safe(run: () => Promise<void>): void {
  try {
    run().catch(() => {});
  } catch {
    // modul tidak tersedia di platform ini
  }
}

/** Tekan lama membuka menu. */
export function hapticLongPress(): void {
  safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
}

/** Transaksi tersimpan. */
export function hapticSuccess(): void {
  safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

/** Transaksi dihapus. */
export function hapticDelete(): void {
  safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}
