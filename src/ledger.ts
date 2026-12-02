export type EntryType = "income" | "expense";

export interface LedgerEntry {
  id: number;
  date: string; // ISO 8601
  type: EntryType;
  category: string;
  description: string;
  amountCents: number;
}

export interface Summary {
  incomeCents: number;
  expenseCents: number;
  profitCents: number;
  byCategory: Record<string, number>;
}

export class Ledger {
  private entries: LedgerEntry[] = [];
  private nextId = 1;

  constructor(initial: LedgerEntry[] = []) {
    for (const e of initial) {
      this.entries.push({ ...e });
      this.nextId = Math.max(this.nextId, e.id + 1);
    }
  }

  record(
    type: EntryType,
    category: string,
    description: string,
    amountCents: number,
    date: Date = new Date(),
  ): LedgerEntry {
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      throw new Error("Amount must be a positive integer (cents)");
    }
    if (!category.trim()) throw new Error("Category is required");
    const entry: LedgerEntry = {
      id: this.nextId++,
      date: date.toISOString(),
      type,
      category,
      description,
      amountCents,
    };
    this.entries.push(entry);
    return { ...entry };
  }

  list(from?: Date, to?: Date): LedgerEntry[] {
    return this.entries
      .filter((e) => {
        const t = new Date(e.date).getTime();
        return (!from || t >= from.getTime()) && (!to || t <= to.getTime());
      })
      .map((e) => ({ ...e }));
  }

  /** Income minus expenses across all entries, in cents. */
  balanceCents(): number {
    return this.summary().profitCents;
  }

  summary(from?: Date, to?: Date): Summary {
    const result: Summary = {
      incomeCents: 0,
      expenseCents: 0,
      profitCents: 0,
      byCategory: {},
    };
    for (const e of this.list(from, to)) {
      const signed = e.type === "income" ? e.amountCents : -e.amountCents;
      if (e.type === "income") result.incomeCents += e.amountCents;
      else result.expenseCents += e.amountCents;
      result.byCategory[e.category] = (result.byCategory[e.category] ?? 0) + signed;
    }
    result.profitCents = result.incomeCents - result.expenseCents;
    return result;
  }
}
