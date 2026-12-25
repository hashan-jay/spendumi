const symbols: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  LKR: "Rs ",
  INR: "₹",
  AUD: "A$",
  CAD: "C$",
  JPY: "¥",
};

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function money(value: number, currency = "USD") {
  const symbol = symbols[currency] ?? `${currency} `;
  const negative = value < 0;
  const [whole, fraction] = Math.abs(value || 0).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${symbol}${grouped}.${fraction}`;
}

export function compactMoney(value: number, currency = "USD") {
  const abs = Math.abs(value || 0);
  if (abs >= 1000) return `${money(value / 1000, currency).replace(/\.00$/, "")}k`;
  return money(value, currency);
}

function dateParts(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return { year, month, day };
}

export function shortDate(value: string) {
  const { month, day } = dateParts(value);
  return `${months[month - 1]} ${day}`;
}

export function fullDate(value: string) {
  const { year, month, day } = dateParts(value);
  return `${months[month - 1]} ${day}, ${year}`;
}

export function monthLabel(year: number, month: number) {
  return `${months[month - 1]} ${year}`;
}
