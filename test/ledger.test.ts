import { test } from "node:test";
import assert from "node:assert/strict";
import { Ledger } from "../src/ledger.js";

test("summarizes income, expenses and profit by category", () => {
  const ledger = new Ledger();
  ledger.record("income", "sales", "", 1000);
  ledger.record("income", "sales", "", 500);
  ledger.record("expense", "rent", "", 800);
  const s = ledger.summary();
  assert.equal(s.incomeCents, 1500);
  assert.equal(s.expenseCents, 800);
  assert.equal(s.profitCents, 700);
  assert.deepEqual(s.byCategory, { sales: 1500, rent: -800 });
  assert.equal(ledger.balanceCents(), 700);
});

test("filters entries by date range", () => {
  const ledger = new Ledger();
  ledger.record("income", "sales", "", 100, new Date("2026-01-15"));
  ledger.record("income", "sales", "", 200, new Date("2026-02-15"));
  const feb = ledger.summary(new Date("2026-02-01"), new Date("2026-02-28"));
  assert.equal(feb.incomeCents, 200);
});

test("rejects invalid amounts", () => {
  const ledger = new Ledger();
  assert.throws(() => ledger.record("income", "sales", "", 0), /positive/);
  assert.throws(() => ledger.record("expense", "rent", "", 9.99), /positive/);
});

test("continues id sequence when loaded from existing entries", () => {
  const first = new Ledger();
  first.record("income", "sales", "", 100);
  first.record("income", "sales", "", 100);
  const reloaded = new Ledger(first.list());
  assert.equal(reloaded.record("income", "sales", "", 100).id, 3);
});
