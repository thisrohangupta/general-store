export interface Product {
  sku: string;
  name: string;
  /** Sale price in cents. */
  priceCents: number;
  quantity: number;
  /** Stock level at or below which the product is flagged as low. */
  reorderLevel: number;
}

function assertNonNegativeInt(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer`);
  }
}

function assertPositiveInt(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }
}

export class Inventory {
  private products = new Map<string, Product>();

  constructor(initial: Product[] = []) {
    for (const p of initial) this.addProduct(p);
  }

  addProduct(product: Product): Product {
    if (!product.sku.trim()) throw new Error("SKU is required");
    if (!product.name.trim()) throw new Error("Name is required");
    if (this.products.has(product.sku)) {
      throw new Error(`Product ${product.sku} already exists`);
    }
    assertNonNegativeInt(product.priceCents, "Price");
    assertNonNegativeInt(product.quantity, "Quantity");
    assertNonNegativeInt(product.reorderLevel, "Reorder level");
    const stored = { ...product };
    this.products.set(stored.sku, stored);
    return { ...stored };
  }

  removeProduct(sku: string): void {
    if (!this.products.delete(sku)) throw new Error(`Unknown product ${sku}`);
  }

  get(sku: string): Product {
    return { ...this.find(sku) };
  }

  list(): Product[] {
    return [...this.products.values()].map((p) => ({ ...p }));
  }

  setPrice(sku: string, priceCents: number): void {
    assertNonNegativeInt(priceCents, "Price");
    this.find(sku).priceCents = priceCents;
  }

  addStock(sku: string, quantity: number): void {
    assertPositiveInt(quantity, "Quantity");
    this.find(sku).quantity += quantity;
  }

  removeStock(sku: string, quantity: number): void {
    assertPositiveInt(quantity, "Quantity");
    const product = this.find(sku);
    if (product.quantity < quantity) {
      throw new Error(
        `Insufficient stock for ${sku}: have ${product.quantity}, need ${quantity}`,
      );
    }
    product.quantity -= quantity;
  }

  lowStock(): Product[] {
    return this.list().filter((p) => p.quantity <= p.reorderLevel);
  }

  /** Total stock value at sale price, in cents. */
  totalValueCents(): number {
    return this.list().reduce((sum, p) => sum + p.priceCents * p.quantity, 0);
  }

  private find(sku: string): Product {
    const product = this.products.get(sku);
    if (!product) throw new Error(`Unknown product ${sku}`);
    return product;
  }
}
