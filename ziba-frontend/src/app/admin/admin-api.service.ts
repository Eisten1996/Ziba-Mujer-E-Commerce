import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { CatalogService } from '../core/catalog.service';
import {
  Category,
  Live,
  Order,
  OrderRequest,
  OrderStatus,
  OrderSummary,
  Page,
  Product,
  SalesChannel,
} from '../core/models';
import { ADMIN_REQUEST } from './admin-auth';

export interface ProductRequest {
  name: string;
  category: Category;
  brand: string | null;
  dimensions: string | null;
  includes: string | null;
  description: string | null;
  regularPrice: number | null;
  price: number;
  promoText: string | null;
  isNew: boolean;
  colors: { id: string | null; name: string; hex: string | null; stock: number }[];
  images: string[];
}

export interface Dashboard {
  ordersToday: number;
  salesToday: number;
  salesMonth: number;
  pendingPayment: number;
  toShip: number;
  liveOrdersToday: number;
  liveActive: boolean;
  lowStock: { slug: string; code: number; productName: string; colorName: string; stock: number }[];
  recentOrders: OrderSummary[];
}

export interface OrderFilters {
  status?: OrderStatus | null;
  channel?: SalesChannel | null;
  q?: string | null;
  page?: number;
}

/** Endpoints del panel. Todas las peticiones van marcadas para llevar las credenciales. */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly catalog = inject(CatalogService);
  private readonly base = `${environment.apiUrl}/api/admin`;
  private readonly ctx = () => ({ context: new HttpContext().set(ADMIN_REQUEST, true) });

  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${this.base}/dashboard`, this.ctx());
  }

  products(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.base}/products`, this.ctx());
  }

  product(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.base}/products/${id}`, this.ctx());
  }

  createProduct(body: ProductRequest): Observable<Product> {
    return this.http.post<Product>(`${this.base}/products`, body, this.ctx()).pipe(tap(() => this.catalog.invalidate()));
  }

  updateProduct(id: string, body: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.base}/products/${id}`, body, this.ctx()).pipe(tap(() => this.catalog.invalidate()));
  }

  setActive(id: string, active: boolean): Observable<Product> {
    return this.http
      .patch<Product>(`${this.base}/products/${id}/active`, { active }, this.ctx())
      .pipe(tap(() => this.catalog.invalidate()));
  }

  setLivePinned(id: string, pinned: boolean): Observable<Product> {
    return this.http
      .patch<Product>(`${this.base}/products/${id}/live`, { pinned }, this.ctx())
      .pipe(tap(() => this.catalog.invalidate()));
  }

  upload(file: Blob): Observable<{ id: string; url: string }> {
    return this.http.post<{ id: string; url: string }>(`${this.base}/media`, file, {
      ...this.ctx(),
      headers: { 'Content-Type': file.type },
    });
  }

  orders(f: OrderFilters): Observable<Page<OrderSummary>> {
    let params = new HttpParams().set('page', f.page ?? 0);
    if (f.status) params = params.set('status', f.status);
    if (f.channel) params = params.set('channel', f.channel);
    if (f.q) params = params.set('q', f.q);
    return this.http.get<Page<OrderSummary>>(`${this.base}/orders`, { ...this.ctx(), params });
  }

  order(code: string): Observable<Order> {
    return this.http.get<Order>(`${this.base}/orders/${encodeURIComponent(code)}`, this.ctx());
  }

  createOrder(body: OrderRequest): Observable<Order> {
    return this.http.post<Order>(`${this.base}/orders`, body, this.ctx()).pipe(tap(() => this.catalog.invalidate()));
  }

  changeStatus(code: string, status: OrderStatus): Observable<Order> {
    return this.http
      .patch<Order>(`${this.base}/orders/${encodeURIComponent(code)}/status`, { status }, this.ctx())
      .pipe(tap(() => this.catalog.invalidate()));
  }

  updateLive(body: { active: boolean; title: string | null; tiktokUser: string }): Observable<Live> {
    return this.http.put<Live>(`${this.base}/live`, body, this.ctx());
  }
}
