import { Injectable, computed, signal } from '@angular/core';
import { Product, ProductColor } from './models';

export interface CartLine {
  productId: string;
  slug: string;
  code: number;
  name: string;
  image: string | null;
  colorId: string;
  colorName: string;
  colorHex: string | null;
  price: number;
  quantity: number;
  /** Stock del color cuando se agregó; el backend vuelve a validarlo al comprar. */
  maxQuantity: number;
}

const STORAGE_KEY = 'ziba.cart.v1';
const MAX_PER_LINE = 20;

/** Carrito en memoria con copia en localStorage. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly _lines = signal<CartLine[]>(load());
  private readonly _open = signal(false);

  readonly lines = this._lines.asReadonly();
  readonly open = this._open.asReadonly();
  readonly count = computed(() => this._lines().reduce((n, l) => n + l.quantity, 0));
  readonly total = computed(() => this._lines().reduce((t, l) => t + l.price * l.quantity, 0));

  /** Agrega una unidad. Devuelve un mensaje si no se pudo. */
  add(product: Product, color: ProductColor, quantity = 1): string | null {
    if (color.stock <= 0) {
      return 'Este color está agotado.';
    }
    const lines = [...this._lines()];
    const i = lines.findIndex((l) => l.colorId === color.id);
    const current = i >= 0 ? lines[i].quantity : 0;
    const max = Math.min(color.stock, MAX_PER_LINE);
    if (current >= max) {
      return color.stock <= MAX_PER_LINE
        ? `Solo hay ${color.stock} ${color.stock === 1 ? 'unidad' : 'unidades'} en ${color.name}.`
        : `Máximo ${MAX_PER_LINE} unidades por color.`;
    }
    const qty = Math.min(current + quantity, max);
    const line: CartLine = {
      productId: product.id,
      slug: product.slug,
      code: product.code,
      name: product.name,
      image: product.images[0] ?? null,
      colorId: color.id,
      colorName: color.name,
      colorHex: color.hex,
      price: product.price,
      quantity: qty,
      maxQuantity: max,
    };
    if (i >= 0) {
      lines[i] = line;
    } else {
      lines.push(line);
    }
    this.set(lines);
    return null;
  }

  setQuantity(colorId: string, quantity: number): void {
    const lines = this._lines()
      .map((l) => (l.colorId === colorId ? { ...l, quantity: Math.min(quantity, l.maxQuantity) } : l))
      .filter((l) => l.quantity > 0);
    this.set(lines);
  }

  remove(colorId: string): void {
    this.set(this._lines().filter((l) => l.colorId !== colorId));
  }

  clear(): void {
    this.set([]);
  }

  show(): void {
    this._open.set(true);
  }

  close(): void {
    this._open.set(false);
  }

  private set(lines: CartLine[]): void {
    this._lines.set(lines);
    try {
      if (lines.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Sin localStorage el carrito sigue en memoria
    }
  }
}

function load(): CartLine[] {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(data) ? data.filter((l) => l && typeof l.colorId === 'string' && l.quantity > 0) : [];
  } catch {
    return [];
  }
}
