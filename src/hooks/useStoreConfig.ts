"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_STORE_CONFIG,
  StoreVisualConfig,
} from "@/app/admin/store-settings/page";

function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://wafiranbackend-1.onrender.com/api/v1"
  ).replace(/\/+$/, "");
}

function extractSettingsPayload(raw: any): Partial<StoreVisualConfig> | null {
  if (!raw || typeof raw !== "object") return null;
  if (raw.data?.settings && typeof raw.data.settings === "object") {
    return raw.data.settings;
  }
  if (raw.data && typeof raw.data === "object" && !Array.isArray(raw.data)) {
    return raw.data;
  }
  if (raw.settings && typeof raw.settings === "object") {
    return raw.settings;
  }
  return null;
}

export function useStoreConfig(): StoreVisualConfig {
  const [config, setConfig] = useState<StoreVisualConfig>(DEFAULT_STORE_CONFIG);

  useEffect(() => {
    let active = true;

    async function fetchLiveSettings() {
      try {
        const res = await fetch(`${getApiBaseUrl()}/settings`, {
          method: "GET",
          cache: "no-store",
        });

        if (!res.ok) return;

        const json = await res.json();
        const extracted = extractSettingsPayload(json);

        if (active && extracted) {
          setConfig((prev) => ({
            ...DEFAULT_STORE_CONFIG,
            ...prev,
            ...extracted,
          }));
        }
      } catch (err) {
        console.error("Failed to fetch store settings:", err);
      }
    }

    fetchLiveSettings();

    window.addEventListener("wafiran-store-config-updated", fetchLiveSettings);

    return () => {
      active = false;
      window.removeEventListener(
        "wafiran-store-config-updated",
        fetchLiveSettings
      );
    };
  }, []);

  return config;
}