import { readFile, writeFile } from "node:fs/promises";
import { Inventory, type Product } from "./inventory.js";
import { Ledger, type LedgerEntry } from "./ledger.js";

export interface StoreData {
  products: Product[];
  entries: LedgerEntry[];
}

/** Ties inventory and bookkeeping together so stock movements are always recorded. */
export class Store {
  readonly inventory: Inventory;
  readonly ledger: Ledger;

  constructor(data: StoreData = { products: [], entries: [] }) {
    this.inventory = new Inventory(data.products);
    this.ledger = new Ledger(data.entries);
  }

  /** Sells items at the current price and records the income. */
  sell(sku: string, quantity: number): LedgerEntry {
    const product = this.inventory.get(sku);
    this.inventory.removeStock(sku, quantity);
    return this.ledger.record(
      "income",
      "sales",
      `Sold ${quantity} x ${product.name} (${sku})`,
      product.priceCents * quantity,
    );
  }

  /** Buys stock from a supplier and records the cost as an expense. */
  purchaseStock(sku: string, quantity: number, unitCostCents: number): LedgerEntry {
    if (!Number.isInteger(unitCostCents) || unitCostCents <= 0) {
      throw new Error("Unit cost must be a positive integer (cents)");
    }
    const product = this.inventory.get(sku);
    this.inventory.addStock(sku, quantity);
    return this.ledger.record(
      "expense",
      "inventory",
      `Purchased ${quantity} x ${product.name} (${sku})`,
      unitCostCents * quantity,
    );
  }

  toJSON(): StoreData {
    return { products: this.inventory.list(), entries: this.ledger.list() };
  }

  static async load(path: string): Promise<Store> {
    try {
      return new Store(JSON.parse(await readFile(path, "utf8")) as StoreData);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return new Store();
      throw err;
    }
  }

  async save(path: string): Promise<void> {
    await writeFile(path, JSON.stringify(this.toJSON(), null, 2));
  }
}
