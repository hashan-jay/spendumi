"use client";

import { useEffect, useState } from "react";
import { getStoredUser } from "./api";

export function useCurrency() {
  const [currency, setCurrency] = useState("USD");

  useEffect(() => {
    setCurrency(getStoredUser()?.currency ?? "USD");
  }, []);

  return currency;
}
