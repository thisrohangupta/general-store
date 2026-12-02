/** Parses a dollar string like "4.99" into integer cents. */
export function parseDollars(input: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(input.trim())) {
    throw new Error(`Invalid amount: ${input}`);
  }
  const [whole, frac = ""] = input.trim().split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
