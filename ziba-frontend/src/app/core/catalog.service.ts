import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Live, Order, OrderRequest, Product } from './models';

const CACHE_MS = 5 * 60 * 1000;

/** Catálogo público, live y pedidos de la tienda. */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private cache: { at: number; data$: Observable<Product[]> } | null = null;

  /** Lista de productos publicados, con caché de 5 minutos. */
  products(): Observable<Product[]> {
    if (!this.cache || Date.now() - this.cache.at > CACHE_MS) {
      const data$ = this.http.get<Product[]>(`${environment.apiUrl}/api/products`).pipe(
        tap({ error: () => (this.cache = null) }),
        shareReplay(1),
      );
      this.cache = { at: Date.now(), data$ };
    }
    return this.cache.data$;
  }

  product(slug: string): Observable<Product> {
    return this.http.get<Product>(`${environment.apiUrl}/api/products/${encodeURIComponent(slug)}`);
  }

  live(): Observable<Live> {
    return this.http.get<Live>(`${environment.apiUrl}/api/live`);
  }

  createOrder(request: OrderRequest): Observable<Order> {
    return this.http.post<Order>(`${environment.apiUrl}/api/orders`, request).pipe(tap(() => this.invalidate()));
  }

  /** Tras comprar o editar, el stock cambió. */
  invalidate(): void {
    this.cache = null;
  }
}
