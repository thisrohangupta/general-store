#!/usr/bin/env node
import { Store } from "./store.js";
import { formatCents, parseDollars } from "./money.js";

const DATA_FILE = process.env.STORE_DATA ?? "store-data.json";

const USAGE = `Usage: general-store <command> [args]

Inventory:
  add <sku> <name> <price> [qty] [reorderLevel]   Add a product (price in dollars)
  remove <sku>                                    Remove a product
  price <sku> <price>                             Change a product's price
  list                                            List all products
  low                                             List products at/below reorder level

Transactions:
  sell <sku> <qty>                                Sell items (records income)
  purchase <sku> <qty> <unitCost>                 Buy stock (records expense)
  income <category> <amount> [description]        Record other income
  expense <category> <amount> [description]       Record other expense

Reports:
  ledger                                          Show all ledger entries
  report                                          Profit & loss summary

Data is stored in ${DATA_FILE} (override with STORE_DATA).`;

function toInt(value: string | undefined, label: string): number {
  const n = Number(value);
  if (value === undefined || !Number.isInteger(n)) {
    throw new Error(`${label} must be an integer`);
  }
  return n;
}

function required(value: string | undefined, label: string): string {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}

async function main(argv: string[]): Promise<void> {
  const [command, ...args] = argv;
  const store = await Store.load(DATA_FILE);
  let changed = true;

  switch (command) {
    case "add": {
      const [sku, name, price, qty = "0", reorder = "5"] = args;
      store.inventory.addProduct({
        sku: required(sku, "sku"),
        name: required(name, "name"),
        priceCents: parseDollars(required(price, "price")),
        quantity: toInt(qty, "Quantity"),
        reorderLevel: toInt(reorder, "Reorder level"),
      });
      console.log(`Added ${sku}`);
      break;
    }
    case "remove":
      store.inventory.removeProduct(required(args[0], "sku"));
      console.log(`Removed ${args[0]}`);
      break;
    case "price":
      store.inventory.setPrice(required(args[0], "sku"), parseDollars(required(args[1], "price")));
      console.log(`Updated price for ${args[0]}`);
      break;
    case "sell": {
      const entry = store.sell(required(args[0], "sku"), toInt(args[1], "Quantity"));
      console.log(`${entry.description}: ${formatCents(entry.amountCents)}`);
      break;
    }
    case "purchase": {
      const entry = store.purchaseStock(
        required(args[0], "sku"),
        toInt(args[1], "Quantity"),
        parseDollars(required(args[2], "unitCost")),
      );
      console.log(`${entry.description}: ${formatCents(entry.amountCents)}`);
      break;
    }
    case "income":
    case "expense": {
      const [category, amount, ...desc] = args;
      store.ledger.record(
        command,
        required(category, "category"),
        desc.join(" "),
        parseDollars(required(amount, "amount")),
      );
      console.log(`Recorded ${command}`);
      break;
    }
    case "list":
    case "low": {
      changed = false;
      const products = command === "list" ? store.inventory.list() : store.inventory.lowStock();
      console.table(
        products.map((p) => ({
          sku: p.sku,
          name: p.name,
          price: formatCents(p.priceCents),
          qty: p.quantity,
          reorderAt: p.reorderLevel,
        })),
      );
      if (command === "list") {
        console.log(`Stock value: ${formatCents(store.inventory.totalValueCents())}`);
      }
      break;
    }
    case "ledger":
      changed = false;
      console.table(
        store.ledger.list().map((e) => ({
          id: e.id,
          date: e.date.slice(0, 10),
          type: e.type,
          category: e.category,
          description: e.description,
          amount: formatCents(e.amountCents),
        })),
      );
      break;
    case "report": {
      changed = false;
      const s = store.ledger.summary();
      console.log(`Income:   ${formatCents(s.incomeCents)}`);
      console.log(`Expenses: ${formatCents(s.expenseCents)}`);
      console.log(`Profit:   ${formatCents(s.profitCents)}`);
      for (const [category, cents] of Object.entries(s.byCategory)) {
        console.log(`  ${category}: ${formatCents(cents)}`);
      }
      break;
    }
    default:
      console.log(USAGE);
      changed = false;
  }

  if (changed) await store.save(DATA_FILE);
}

main(process.argv.slice(2)).catch((err: unknown) => {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
