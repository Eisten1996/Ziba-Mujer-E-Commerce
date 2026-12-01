import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ImagePipe, SolesPipe, discountPercent } from '../core/format';
import { Product } from '../core/models';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, SolesPipe, ImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = product();
    <a [routerLink]="['/producto', p.slug]" class="group block focus-visible:rounded-2xl">
      <div class="relative aspect-[4/5] overflow-hidden rounded-2xl bg-ziba-100">
        <img
          [src]="p.images[0] | img: 'thumb'"
          [alt]="p.name"
          width="420"
          height="525"
          loading="lazy"
          class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          [class.opacity-60]="soldOut()"
        />
        <div class="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
          @if (p.livePinned) {
            <span class="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white">
              <span class="live-dot h-1.5 w-1.5 rounded-full bg-live" aria-hidden="true"></span> En el live
            </span>
          }
          @if (p.isNew) {
            <span class="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-ziba-800">Nuevo</span>
          }
          @if (discount(); as d) {
            <span class="rounded-full bg-ziba-700 px-2.5 py-1 text-[11px] font-semibold text-white">−{{ d }}%</span>
          }
        </div>
        @if (soldOut()) {
          <span class="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold tracking-wide text-ink uppercase">Agotado</span>
        }
        <span class="absolute right-2.5 bottom-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] text-ink-soft">N.º {{ p.code }}</span>
      </div>
      <div class="mt-3 px-0.5">
        <h3 class="line-clamp-2 text-sm leading-snug font-medium group-hover:text-ziba-800">{{ p.name }}</h3>
        <div class="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span class="font-semibold">{{ p.price | soles }}</span>
          @if (p.regularPrice) {
            <span class="text-xs text-ink-soft line-through">{{ p.regularPrice | soles }}</span>
          }
          @if (p.promoText) {
            <span class="text-xs font-medium text-ziba-700">{{ p.promoText }}</span>
          }
        </div>
        <div class="mt-2 flex gap-1" [attr.aria-label]="'Colores: ' + colorNames()">
          @for (c of p.colors; track c.id) {
            <span
              class="h-3.5 w-3.5 rounded-full ring-1 ring-ink/20"
              [class.opacity-30]="c.stock === 0"
              [style.background]="c.hex ?? '#ddd'"
              [title]="c.name + (c.stock === 0 ? ' (agotado)' : '')"
            ></span>
          }
        </div>
      </div>
    </a>
  `,
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  protected readonly soldOut = computed(() => this.product().totalStock === 0);
  protected readonly discount = computed(() => discountPercent(this.product().regularPrice, this.product().price));
  protected readonly colorNames = computed(() => this.product().colors.map((c) => c.name).join(', '));
}
