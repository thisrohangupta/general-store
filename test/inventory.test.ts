import { test } from "node:test";
import assert from "node:assert/strict";
import { Inventory, type Product } from "../src/inventory.js";

const flour: Product = { sku: "FLR", name: "Flour", priceCents: 499, quantity: 10, reorderLevel: 3 };

test("adds products and rejects duplicates or invalid values", () => {
  const inv = new Inventory();
  inv.addProduct(flour);
  assert.equal(inv.get("FLR").name, "Flour");
  assert.throws(() => inv.addProduct(flour), /already exists/);
  assert.throws(() => inv.addProduct({ ...flour, sku: "X", priceCents: 1.5 }), /Price/);
  assert.throws(() => inv.addProduct({ ...flour, sku: "Y", quantity: -1 }), /Quantity/);
});

test("adjusts stock and prevents overselling", () => {
  const inv = new Inventory([flour]);
  inv.addStock("FLR", 5);
  inv.removeStock("FLR", 12);
  assert.equal(inv.get("FLR").quantity, 3);
  assert.throws(() => inv.removeStock("FLR", 4), /Insufficient stock/);
  assert.throws(() => inv.addStock("FLR", 0), /positive/);
});

test("returned products are copies and cannot mutate internal state", () => {
  const inv = new Inventory([flour]);
  inv.get("FLR").quantity = 999;
  assert.equal(inv.get("FLR").quantity, 10);
});

test("reports low stock and total value", () => {
  const inv = new Inventory([
    flour,
    { sku: "EGG", name: "Eggs", priceCents: 300, quantity: 2, reorderLevel: 6 },
  ]);
  assert.deepEqual(inv.lowStock().map((p) => p.sku), ["EGG"]);
  assert.equal(inv.totalValueCents(), 10 * 499 + 2 * 300);
});

test("throws for unknown products", () => {
  const inv = new Inventory();
  assert.throws(() => inv.get("NOPE"), /Unknown product/);
  assert.throws(() => inv.removeProduct("NOPE"), /Unknown product/);
});
