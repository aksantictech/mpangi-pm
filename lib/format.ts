import type { ContractCurrency } from "@/types/database";

const CURRENCY_LOCALE: Record<ContractCurrency, { locale: string; currency: string }> = {
  USD: { locale: "en-US", currency: "USD" },
  CDF: { locale: "fr-CD", currency: "CDF" },
  AUTRE: { locale: "fr-FR", currency: "USD" },
};

export function formatAmount(amount: number | null | undefined, currency: ContractCurrency = "USD"): string {
  if (amount === null || amount === undefined) return "—";
  const { locale, currency: code } = CURRENCY_LOCALE[currency];
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
