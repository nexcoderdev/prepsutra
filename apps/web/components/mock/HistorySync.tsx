"use client";

import { useEffect } from "react";
import { addHistory, getAnonId, type HistoryEntry } from "@/lib/store";

/** Re-adds the attempt to local history only for the device that took it (shared result links stay out of others' history). */
export function HistorySync({ entry, owner }: { entry: HistoryEntry; owner: string }) {
  useEffect(() => {
    if (getAnonId() === owner) addHistory(entry);
  }, [entry, owner]);
  return null;
}
