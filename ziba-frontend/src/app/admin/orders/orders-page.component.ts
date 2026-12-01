import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { SolesPipe } from '../../core/format';
import { CHANNEL_LABEL, OrderStatus, OrderSummary, Page, STATUS_LABEL, SalesChannel } from '../../core/models';
import { AdminApiService } from '../admin-api.service';
import { ChannelBadgeComponent, LimaDatePipe, StatusBadgeComponent } from '../shared';

type State = { status: 'loading' } | { status: 'error' } | { status: 'ok'; page: Page<OrderSummary> };

/** Listado de órdenes. Filtros y página viven en la URL. */
@Component({
  selector: 'app-orders-page',
  imports: [RouterLink, SolesPipe, StatusBadgeComponent, ChannelBadgeComponent, LimaDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <h1 class="font-display text-3xl">Órdenes</h1>
      <a routerLink="/admin/live" class="btn-pink">+ Pedido del live</a>
    </div>

    <div class="mt-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
      <label class="block">
        <span class="sr-only">Buscar</span>
        <input type="search" class="field" placeholder="Buscar por cliente, celular, código o @tiktok" [value]="params().q" (input)="go({ q: $any($event.target).value, page: 0 })" />
      </label>
      <label class="block">
        <span class="sr-only">Estado</span>
        <select class="field" [value]="params().status" (change)="go({ status: $any($event.target).value, page: 0 })">
          <option value="">Todos los estados</option>
          @for (s of statuses; track s) { <option [value]="s">{{ statusLabel[s] }}</option> }
        </select>
      </label>
      <label class="block">
        <span class="sr-only">Canal</span>
        <select class="field" [value]="params().channel" (change)="go({ channel: $any($event.target).value, page: 0 })">
          <option value="">Todos los canales</option>
          @for (c of channels; track c) { <option [value]="c">{{ channelLabel[c] }}</option> }
        </select>
      </label>
    </div>

    @switch (state().status) {
      @case ('loading') { <p class="mt-8 text-ink-soft">Cargando órdenes...</p> }
      @case ('error') {
        <div class="card mt-6 p-6"><p class="text-ink-soft">No pudimos cargar las órdenes.</p><button class="btn-primary mt-3" (click)="go({})">Reintentar</button></div>
      }
      @case ('ok') {
        @let pg = page()!;
        @if (pg.content.length === 0) {
          <div class="card mt-6 p-8 text-center text-ink-soft">No hay órdenes con estos filtros.</div>
        } @else {
          <div class="card mt-6 overflow-hidden">
            <table class="w-full text-sm">
              <thead class="hidden bg-ziba-50 text-left text-xs text-ink-soft sm:table-header-group">
                <tr><th class="px-4 py-3 font-medium">Código</th><th class="px-4 py-3 font-medium">Cliente</th><th class="px-4 py-3 font-medium">Canal</th><th class="px-4 py-3 font-medium">Fecha</th><th class="px-4 py-3 text-right font-medium">Total</th><th class="px-4 py-3 font-medium">Estado</th></tr>
              </thead>
              <tbody class="divide-y divide-ink/8">
                @for (o of pg.content; track o.orderCode) {
                  <tr class="cursor-pointer hover:bg-ziba-50 max-sm:flex max-sm:flex-wrap max-sm:gap-x-3 max-sm:px-4 max-sm:py-3" (click)="open(o.orderCode)">
                    <td class="sm:px-4 sm:py-3"><a [routerLink]="['/admin/ordenes', o.orderCode]" class="font-medium text-ziba-800 hover:underline" (click)="$event.stopPropagation()">{{ o.orderCode }}</a></td>
                    <td class="max-sm:w-full sm:px-4 sm:py-3">{{ o.customerName }}<span class="block text-xs text-ink-soft">{{ o.customerPhone }}{{ o.tiktokUser ? ' · @' + o.tiktokUser : '' }}</span></td>
                    <td class="sm:px-4 sm:py-3"><app-channel-badge [channel]="o.channel" /></td>
                    <td class="text-ink-soft sm:px-4 sm:py-3">{{ o.createdAt | limaDate }}</td>
                    <td class="font-semibold sm:px-4 sm:py-3 sm:text-right">{{ o.total | soles }}</td>
                    <td class="sm:px-4 sm:py-3"><app-status-badge [status]="o.status" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <nav class="mt-4 flex items-center justify-between text-sm" aria-label="Paginación">
            <span class="text-ink-soft">{{ pg.totalElements }} órdenes · página {{ pg.page + 1 }} de {{ pg.totalPages || 1 }}</span>
            <div class="flex gap-2">
              <button class="btn-outline px-4 py-1.5" [disabled]="pg.page === 0" (click)="go({ page: pg.page - 1 })">Anterior</button>
              <button class="btn-outline px-4 py-1.5" [disabled]="pg.page + 1 >= pg.totalPages" (click)="go({ page: pg.page + 1 })">Siguiente</button>
            </div>
          </nav>
        }
      }
    }
  `,
})
export class OrdersPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly statuses = Object.keys(STATUS_LABEL) as OrderStatus[];
  protected readonly channels = Object.keys(CHANNEL_LABEL) as SalesChannel[];
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly channelLabel = CHANNEL_LABEL;

  private readonly params$ = this.route.queryParamMap.pipe(
    map((p) => ({
      status: p.get('status') ?? '',
      channel: p.get('channel') ?? '',
      q: p.get('q') ?? '',
      page: Number(p.get('page') ?? 0) || 0,
    })),
  );
  protected readonly params = toSignal(this.params$, { initialValue: { status: '', channel: '', q: '', page: 0 } });

  protected readonly state = toSignal(
    this.params$.pipe(
      debounceTime(150),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      switchMap((p) =>
        this.api
          .orders({ status: (p.status || null) as OrderStatus | null, channel: (p.channel || null) as SalesChannel | null, q: p.q || null, page: p.page })
          .pipe(
            map((page): State => ({ status: 'ok', page })),
            catchError(() => of<State>({ status: 'error' })),
            startWith<State>({ status: 'loading' }),
          ),
      ),
    ),
    { initialValue: { status: 'loading' } as State },
  );
  protected readonly page = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.page : null;
  });

  protected go(change: Partial<{ status: string; channel: string; q: string; page: number }>): void {
    const next = { ...this.params(), ...change };
    void this.router.navigate([], {
      queryParams: { status: next.status || null, channel: next.channel || null, q: next.q || null, page: next.page || null },
      replaceUrl: true,
    });
  }

  protected open(code: string): void {
    void this.router.navigate(['/admin/ordenes', code]);
  }
}
