import { useCallback } from "react";
import { useToast } from "../components/Toast";
import type { Transaction } from "../lib/types";
import { useAppData } from "./AppDataContext";
import { hapticDelete } from "../lib/haptics";

/**
 * Hapus transaksi langsung (tanpa dialog konfirmasi), lalu tampilkan toast
 * "Transaksi dihapus · Batalkan" yang mengembalikannya ke posisi semula.
 */
export function useDeleteWithUndo(): (ids: string[]) => void {
  const { data, deleteTransactions, restoreTransactions } = useAppData();
  const toast = useToast();

  return useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      const removed: Array<{ tx: Transaction; index: number }> = [];
      data.transactions.forEach((tx, index) => {
        if (idSet.has(tx.id)) removed.push({ tx, index });
      });
      if (removed.length === 0) return;
      deleteTransactions(ids);
      hapticDelete();
      toast({
        message: removed.length === 1 ? "Transaksi dihapus" : `${removed.length} transaksi dihapus`,
        icon: "trash",
        actionLabel: "Batalkan",
        onAction: () => restoreTransactions(removed),
      });
    },
    [data.transactions, deleteTransactions, restoreTransactions, toast]
  );
}
