import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { SolesPipe } from '../core/format';
import { AdminApiService, Dashboard } from './admin-api.service';
import { ChannelBadgeComponent, LimaDatePipe, StatusBadgeComponent } from './shared';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: Dashboard };

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, SolesPipe, StatusBadgeComponent, ChannelBadgeComponent, LimaDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-display text-3xl">Hola 💕</h1>
        <p class="text-sm text-ink-soft">Así va la tienda hoy.</p>
      </div>
      <div class="flex gap-2">
        <a routerLink="/admin/live" class="btn-pink">Ir al live</a>
        <a routerLink="/admin/productos/nuevo" class="btn-outline">Nuevo producto</a>
      </div>
    </div>

    @switch (state().status) {
      @case ('loading') { <p class="mt-8 text-ink-soft">Cargando...</p> }
      @case ('error') {
        <div class="card mt-8 p-6"><p class="text-ink-soft">No pudimos cargar el resumen.</p><button class="btn-primary mt-3" (click)="reload.set(reload() + 1)">Reintentar</button></div>
      }
      @case ('ok') {
        @let d = data()!;
        @if (d.liveActive) {
          <a routerLink="/admin/live" class="mt-6 flex items-center gap-3 rounded-2xl bg-ink px-5 py-4 text-white">
            <span class="live-dot h-3 w-3 rounded-full bg-live" aria-hidden="true"></span>
            <span><strong>Estás en vivo.</strong> {{ d.liveOrdersToday }} pedidos del live hoy.</span>
            <span class="ml-auto" aria-hidden="true">→</span>
          </a>
        }
        <dl class="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="card p-4"><dt class="text-xs text-ink-soft">Ventas de hoy</dt><dd class="mt-1 text-2xl font-semibold">{{ d.salesToday | soles }}</dd></div>
          <div class="card p-4"><dt class="text-xs text-ink-soft">Ventas del mes</dt><dd class="mt-1 text-2xl font-semibold">{{ d.salesMonth | soles }}</dd></div>
          <a routerLink="/admin/ordenes" [queryParams]="{ status: 'PENDING_PAYMENT' }" class="card p-4 hover:ring-2 hover:ring-ziba-200">
            <dt class="text-xs text-ink-soft">Por cobrar</dt><dd class="mt-1 text-2xl font-semibold text-amber-800">{{ d.pendingPayment }}</dd>
          </a>
          <a routerLink="/admin/ordenes" [queryParams]="{ status: 'PAID' }" class="card p-4 hover:ring-2 hover:ring-ziba-200">
            <dt class="text-xs text-ink-soft">Pagadas por enviar</dt><dd class="mt-1 text-2xl font-semibold text-sky-800">{{ d.toShip }}</dd>
          </a>
        </dl>
        <p class="mt-2 text-xs text-ink-soft">Las ventas cuentan pedidos pagados, enviados o entregados. Pedidos de hoy: {{ d.ordersToday }}.</p>

        <div class="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section class="card p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-xl">Últimos pedidos</h2>
              <a routerLink="/admin/ordenes" class="text-sm text-ziba-800 hover:underline">Ver todos</a>
            </div>
            @if (d.recentOrders.length) {
              <ul class="mt-3 divide-y divide-ink/8">
                @for (o of d.recentOrders; track o.orderCode) {
                  <li>
                    <a [routerLink]="['/admin/ordenes', o.orderCode]" class="flex items-center gap-3 py-3 hover:bg-ziba-50">
                      <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-medium">{{ o.customerName }} <span class="font-normal text-ink-soft">· {{ o.orderCode }}</span></p>
                        <p class="flex gap-2 text-xs text-ink-soft"><app-channel-badge [channel]="o.channel" /> {{ o.createdAt | limaDate }}</p>
                      </div>
                      <span class="text-sm font-semibold">{{ o.total | soles }}</span>
                      <app-status-badge [status]="o.status" />
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-3 text-sm text-ink-soft">Aún no hay pedidos.</p>
            }
          </section>

          <section class="card p-5">
            <h2 class="font-display text-xl">Stock bajo</h2>
            <p class="text-xs text-ink-soft">Colores con 2 unidades o menos.</p>
            @if (d.lowStock.length) {
              <ul class="mt-3 divide-y divide-ink/8 text-sm">
                @for (s of d.lowStock; track $index) {
                  <li class="flex items-center justify-between gap-2 py-2.5">
                    <span class="min-w-0 truncate">N.º {{ s.code }} {{ s.productName }} · <span class="text-ink-soft">{{ s.colorName }}</span></span>
                    <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" [class]="s.stock === 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'">
                      {{ s.stock === 0 ? 'Agotado' : s.stock + ' ud.' }}
                    </span>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-3 text-sm text-ink-soft">Todo con buen stock.</p>
            }
          </section>
        </div>
      }
    }
  `,
})
export class DashboardComponent {
  private readonly api = inject(AdminApiService);
  protected readonly reload = signal(0);
  protected readonly state = toSignal(
    toObservable(this.reload).pipe(
      switchMap(() =>
        this.api.dashboard().pipe(
          map((data): State => ({ status: 'ok', data })),
          catchError(() => of<State>({ status: 'error' })),
          startWith<State>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as State },
  );
  protected data(): Dashboard | null {
    const s = this.state();
    return s.status === 'ok' ? s.data : null;
  }
}
