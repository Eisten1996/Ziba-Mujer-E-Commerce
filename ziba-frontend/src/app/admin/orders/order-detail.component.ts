import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ImagePipe, SolesPipe, errorMessage } from '../../core/format';
import { DELIVERY_LABEL, Order, OrderStatus, STATUS_LABEL } from '../../core/models';
import { customerWhatsappUrl } from '../../core/whatsapp';
import { AdminApiService } from '../admin-api.service';
import { ChannelBadgeComponent, ConfirmDialogComponent, LimaDatePipe, StatusBadgeComponent } from '../shared';

type State = { status: 'loading' } | { status: 'notfound' } | { status: 'error' } | { status: 'ok'; order: Order };

const ACTION_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: '',
  PAID: 'Marcar como pagado',
  SHIPPED: 'Marcar como enviado',
  DELIVERED: 'Marcar como entregado',
  CANCELLED: 'Cancelar pedido',
};

@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, SolesPipe, ImagePipe, StatusBadgeComponent, ChannelBadgeComponent, LimaDatePipe, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/ordenes" class="inline-block py-2 text-sm text-ink-soft hover:text-ziba-800">← Órdenes</a>

    @switch (state().status) {
      @case ('loading') { <p class="mt-4 text-ink-soft">Cargando...</p> }
      @case ('notfound') { <div class="card mt-4 p-6">La orden {{ code() }} no existe.</div> }
      @case ('error') { <div class="card mt-4 p-6"><p>No pudimos cargar la orden.</p><button class="btn-primary mt-3" (click)="reload.set(reload() + 1)">Reintentar</button></div> }
      @case ('ok') {
        @let o = order()!;
        <div class="mt-2 flex flex-wrap items-center gap-3">
          <h1 class="font-display text-3xl">{{ o.orderCode }}</h1>
          <app-status-badge [status]="o.status" />
          <app-channel-badge [channel]="o.channel" />
        </div>
        <p class="text-sm text-ink-soft">Creada el {{ o.createdAt | limaDate: "dd/MM/yyyy 'a las' HH:mm" }}</p>

        @if (notice()) {
          <p class="mt-4 rounded-xl p-3 text-sm" [class]="noticeError() ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-900'" role="status">{{ notice() }}</p>
        }

        <div class="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section class="card p-5">
            <h2 class="font-display text-xl">Productos</h2>
            <ul class="mt-3 divide-y divide-ink/8">
              @for (i of o.items; track $index) {
                <li class="flex items-center gap-3 py-3">
                  <img [src]="i.imageUrl | img: 'thumb'" alt="" width="48" height="60" class="h-16 w-12 rounded-lg object-cover" />
                  <div class="min-w-0 flex-1 text-sm">
                    <p class="font-medium">N.º {{ i.productCode }} · {{ i.productName }}</p>
                    <p class="text-ink-soft">{{ i.colorName }} · {{ i.quantity }} × {{ i.unitPrice | soles }}</p>
                  </div>
                  <span class="text-sm font-semibold">{{ i.subtotal | soles }}</span>
                </li>
              }
            </ul>
            <p class="mt-2 flex justify-between border-t border-ink/10 pt-3 text-lg font-semibold"><span>Total</span><span>{{ o.total | soles }}</span></p>
          </section>

          <div class="space-y-6">
            <section class="card p-5 text-sm">
              <h2 class="font-display text-xl">Clienta</h2>
              <dl class="mt-3 space-y-2">
                <div><dt class="text-xs text-ink-soft">Nombre</dt><dd>{{ o.customerName }}</dd></div>
                <div><dt class="text-xs text-ink-soft">Celular</dt><dd>{{ o.customerPhone }}</dd></div>
                @if (o.tiktokUser) { <div><dt class="text-xs text-ink-soft">TikTok</dt><dd>&#64;{{ o.tiktokUser }}</dd></div> }
                <div><dt class="text-xs text-ink-soft">Entrega</dt><dd>{{ delivery[o.deliveryMethod] }}</dd></div>
                @if (o.deliveryAddress) { <div><dt class="text-xs text-ink-soft">Dirección</dt><dd>{{ o.deliveryAddress }}{{ o.district ? ', ' + o.district : '' }}</dd></div> }
                @if (o.notes) { <div><dt class="text-xs text-ink-soft">Notas</dt><dd>{{ o.notes }}</dd></div> }
              </dl>
              <a [href]="whatsapp()" target="_blank" rel="noopener" class="btn-outline mt-4 w-full">Escribir por WhatsApp</a>
            </section>

            <section class="card p-5">
              <h2 class="font-display text-xl">Estado</h2>
              @if (o.allowedNext.length) {
                <div class="mt-3 flex flex-col gap-2">
                  @for (s of o.allowedNext; track s) {
                    <button type="button" [disabled]="saving()" (click)="ask(s)"
                      [class]="s === 'CANCELLED' ? 'btn border border-red-200 bg-white text-red-800 hover:bg-red-50' : 'btn-primary'">
                      {{ actionLabel[s] }}
                    </button>
                  }
                </div>
                <p class="mt-3 text-xs text-ink-soft">Cancelar devuelve las unidades al stock.</p>
              } @else {
                <p class="mt-2 text-sm text-ink-soft">Este pedido está {{ statusLabel[o.status].toLowerCase() }} y ya no cambia.</p>
              }
            </section>
          </div>
        </div>

        <app-confirm-dialog
          [open]="pending() !== null"
          [heading]="pending() ? actionLabel[pending()!] + '?' : ''"
          [message]="pending() === 'CANCELLED' ? 'El pedido quedará cancelado y sus unidades vuelven al stock. No se puede deshacer.' : 'Este cambio no se puede deshacer.'"
          [confirmLabel]="pending() ? actionLabel[pending()!] : ''"
          [danger]="pending() === 'CANCELLED'"
          (confirmed)="confirm()"
          (cancelled)="pending.set(null)"
        />
      }
    }
  `,
})
export class OrderDetailComponent {
  readonly code = input.required<string>();
  private readonly api = inject(AdminApiService);
  protected readonly delivery = DELIVERY_LABEL;
  protected readonly actionLabel = ACTION_LABEL;
  protected readonly statusLabel = STATUS_LABEL;

  protected readonly reload = signal(0);
  protected readonly saving = signal(false);
  protected readonly pending = signal<OrderStatus | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly noticeError = signal(false);
  private readonly updated = signal<Order | null>(null);

  private readonly loaded = toSignal(
    toObservable(computed(() => ({ code: this.code(), n: this.reload() }))).pipe(
      switchMap(({ code }) =>
        this.api.order(code).pipe(
          map((order): State => ({ status: 'ok', order })),
          catchError((e: unknown) => of<State>({ status: e instanceof HttpErrorResponse && e.status === 404 ? 'notfound' : 'error' })),
          startWith<State>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as State },
  );

  protected readonly state = computed<State>(() => {
    const u = this.updated();
    const l = this.loaded();
    return u && l.status === 'ok' ? { status: 'ok', order: u } : l;
  });
  protected readonly order = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.order : null;
  });
  protected readonly whatsapp = computed(() => (this.order() ? customerWhatsappUrl(this.order()!) : ''));

  protected ask(s: OrderStatus): void {
    if (s === 'CANCELLED' || s === 'DELIVERED') {
      this.pending.set(s);
    } else {
      this.change(s);
    }
  }

  protected confirm(): void {
    const s = this.pending();
    this.pending.set(null);
    if (s) this.change(s);
  }

  private change(s: OrderStatus): void {
    this.saving.set(true);
    this.notice.set(null);
    this.api.changeStatus(this.code(), s).subscribe({
      next: (o) => {
        this.updated.set(o);
        this.saving.set(false);
        this.noticeError.set(false);
        this.notice.set(`Listo: ahora está ${STATUS_LABEL[o.status].toLowerCase()}.`);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        this.noticeError.set(true);
        this.notice.set(errorMessage(e));
        if (e instanceof HttpErrorResponse && e.status === 409) {
          this.updated.set(null);
          this.reload.update((n) => n + 1);
        }
      },
    });
  }
}
