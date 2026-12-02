import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store } from "../src/store.js";
import { formatCents, parseDollars } from "../src/money.js";

function seeded(): Store {
  const store = new Store();
  store.inventory.addProduct({ sku: "MLK", name: "Milk", priceCents: 350, quantity: 5, reorderLevel: 2 });
  return store;
}

test("selling reduces stock and records income", () => {
  const store = seeded();
  const entry = store.sell("MLK", 2);
  assert.equal(entry.amountCents, 700);
  assert.equal(store.inventory.get("MLK").quantity, 3);
  assert.equal(store.ledger.summary().incomeCents, 700);
});

test("a failed sale leaves the ledger untouched", () => {
  const store = seeded();
  assert.throws(() => store.sell("MLK", 50), /Insufficient stock/);
  assert.equal(store.ledger.list().length, 0);
});

test("purchasing stock increases quantity and records expense", () => {
  const store = seeded();
  store.purchaseStock("MLK", 10, 200);
  assert.equal(store.inventory.get("MLK").quantity, 15);
  assert.equal(store.ledger.summary().expenseCents, 2000);
});

test("saves and loads from disk", async () => {
  const dir = await mkdtemp(join(tmpdir(), "store-"));
  try {
    const path = join(dir, "data.json");
    const store = seeded();
    store.sell("MLK", 1);
    await store.save(path);
    const loaded = await Store.load(path);
    assert.deepEqual(loaded.toJSON(), store.toJSON());
    assert.deepEqual((await Store.load(join(dir, "missing.json"))).toJSON(), {
      products: [],
      entries: [],
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("parses and formats money without floating point errors", () => {
  assert.equal(parseDollars("4.99"), 499);
  assert.equal(parseDollars("10"), 1000);
  assert.equal(parseDollars("0.5"), 50);
  assert.throws(() => parseDollars("1.999"), /Invalid amount/);
  assert.throws(() => parseDollars("-1"), /Invalid amount/);
  assert.equal(formatCents(123456), "$1234.56");
  assert.equal(formatCents(-5), "-$0.05");
});
