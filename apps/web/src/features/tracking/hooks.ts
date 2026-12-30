"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type {
  CarrierCode,
  ParcelResponseDto,
  ParcelStatus,
  TrackLookupRequest,
} from "@mee9/shared";
import { lookupTracking } from "./api";

const HISTORY_KEY = "mee9_tracking_history";
const MAX_HISTORY = 10;

export interface TrackingHistoryItem {
  trackingNumber: string;
  carrierCode: CarrierCode;
  currentStatus: ParcelStatus;
  checkedAt: string;
}

export function useTrackingLookup() {
  return useMutation({
    mutationFn: (input: TrackLookupRequest) => lookupTracking(input),
  });
}

export function useTrackingHistory() {
  const [items, setItems] = useState<TrackingHistoryItem[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        setItems(parsed.slice(0, MAX_HISTORY) as TrackingHistoryItem[]);
      }
    } catch {
      // Ignore corrupt localStorage entries
    }
  }, []);

  const persist = useCallback((next: TrackingHistoryItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const saveResult = useCallback(
    (result: ParcelResponseDto) => {
      setItems((prev) => {
        const filtered = prev.filter(
          (item) => item.trackingNumber !== result.trackingNumber,
        );
        const next: TrackingHistoryItem[] = [
          {
            trackingNumber: result.trackingNumber,
            carrierCode: result.carrierCode,
            currentStatus: result.currentStatus,
            checkedAt: new Date().toISOString(),
          },
          ...filtered,
        ].slice(0, MAX_HISTORY);

        try {
          window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [],
  );

  const removeItem = useCallback(
    (trackingNumber: string) => {
      persist(items.filter((item) => item.trackingNumber !== trackingNumber));
    },
    [items, persist],
  );

  const clearHistory = useCallback(() => {
    persist([]);
  }, [persist]);

  return { items, saveResult, removeItem, clearHistory };
}
