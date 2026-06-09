"use client";

import { useEffect } from "react";

export function ApiWarmup() {
  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 150_000);

    void fetch("/api/warm", { signal: controller.signal }).catch(() => {
      // Best-effort warm-up; ignore failures (cold API, offline dev, etc.).
    });

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return null;
}
