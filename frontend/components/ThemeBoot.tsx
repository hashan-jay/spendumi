"use client";

import { useEffect } from "react";

export function ThemeBoot() {
  useEffect(() => {
    const stored = localStorage.getItem("spendumi.theme");
    const light = stored ? stored === "light" : window.matchMedia("(prefers-color-scheme: light)").matches;
    document.documentElement.classList.toggle("light", light);
  }, []);
  return null;
}
