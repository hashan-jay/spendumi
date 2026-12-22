"use client";

import { useEffect } from "react";

export function useRefresh(load: () => void) {
  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("spendumi:refresh", handler);
    return () => window.removeEventListener("spendumi:refresh", handler);
  }, [load]);
}
