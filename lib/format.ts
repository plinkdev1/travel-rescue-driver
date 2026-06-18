export function formatMoney(amountMinor: number, currency: string, locale = "en"): string {
  const fmt = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2;
  return fmt.format(amountMinor / 10 ** digits);
}

export const STATUS_LABEL: Record<string, string> = {
  confirmed: "Confirmed",
  dispatched: "Dispatched",
  picked_up: "Picked up",
  active: "In use",
  return_initiated: "Return started",
  // v2 sealed-custody states
  staged: "Staged",
  dispensed: "Dispensed",
  returned_sealed: "Sealed return",
};

export const LEG_LABEL: Record<string, string> = {
  delivery: "Deliver to customer",
  pickup: "Collect return",
};
