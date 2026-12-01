import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SolesPipe } from '../core/format';
import { DELIVERY_LABEL, Order } from '../core/models';
import { orderWhatsappUrl } from '../core/whatsapp';

/** Confirmación del pedido: el detalle llega en el estado de la navegación. */
@Component({
  selector: 'app-order-success',
  imports: [RouterLink, SolesPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="watercolor">
      <div class="mx-auto max-w-xl px-4 py-14 text-center sm:px-6">
        <img src="brand/ziba-logo.webp" alt="" width="287" height="312" class="mx-auto h-24 w-auto" />
        <h1 class="mt-6 font-display text-4xl">¡Gracias por tu pedido!</h1>
        <p class="mt-2 text-ink-soft">Tu código es</p>
        <p class="mt-1 text-3xl font-semibold tracking-wide text-ziba-800">{{ code() }}</p>

        @if (order(); as o) {
          <div class="card mt-8 p-5 text-left">
            <ul class="space-y-2 text-sm">
              @for (i of o.items; track $index) {
                <li class="flex justify-between gap-3"><span>{{ i.quantity }} × {{ i.productName }} ({{ i.colorName }})</span><span>{{ i.subtotal | soles }}</span></li>
              }
            </ul>
            <p class="mt-3 flex justify-between border-t border-ink/10 pt-3 font-semibold"><span>Total</span><span>{{ o.total | soles }}</span></p>
            <p class="mt-2 text-xs text-ink-soft">{{ delivery[o.deliveryMethod] }}{{ o.deliveryAddress ? ' · ' + o.deliveryAddress : '' }}</p>
          </div>
          <a [href]="whatsapp()" target="_blank" rel="noopener" class="btn-pink mt-6 w-full py-3.5 text-base">Enviar pedido por WhatsApp y pagar</a>
          <p class="mt-2 text-xs text-ink-soft">Te separamos tu pedido. Escríbenos para coordinar el pago (Yape, Plin o transferencia).</p>
        } @else {
          <p class="mt-6 text-sm text-ink-soft">Escríbenos por WhatsApp con tu código para coordinar el pago y la entrega.</p>
        }
        <a routerLink="/" class="btn-outline mt-6">Seguir viendo el catálogo</a>
      </div>
    </div>
  `,
})
export class OrderSuccessComponent {
  readonly code = input.required<string>();
  protected readonly delivery = DELIVERY_LABEL;
  protected readonly order = computed<Order | null>(() => {
    const o = (history.state as { order?: Order } | null)?.order;
    return o && o.orderCode === this.code() ? o : null;
  });
  protected readonly whatsapp = computed(() => (this.order() ? orderWhatsappUrl(this.order()!) : ''));
}
