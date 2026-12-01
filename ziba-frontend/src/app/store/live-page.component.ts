import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CartService } from '../core/cart.service';
import { CatalogService } from '../core/catalog.service';
import { ImagePipe, SolesPipe } from '../core/format';
import { LiveService } from '../core/live.service';
import { Product, ProductColor } from '../core/models';
import { ProductCardComponent } from './product-card.component';

/** Página para quien llega desde el live: lo que se está mostrando, con compra rápida. */
@Component({
  selector: 'app-live-page',
  imports: [RouterLink, SolesPipe, ImagePipe, ProductCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let l = live.live();
    <section class="watercolor">
      <div class="mx-auto max-w-5xl px-4 py-10 text-center sm:px-6">
        @if (l?.active) {
          <p class="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-white">
            <span class="live-dot h-2.5 w-2.5 rounded-full bg-live" aria-hidden="true"></span> EN VIVO AHORA
          </p>
          <h1 class="mt-4 font-display text-4xl sm:text-5xl">{{ l!.title || 'Live de Zibá Mujer' }}</h1>
          <p class="mx-auto mt-3 max-w-xl text-ink-soft">
            Elige el color, toca <strong>“Lo quiero”</strong> y finaliza tu pedido. Separamos tu cartera apenas confirmas.
          </p>
          <a [href]="l!.tiktokUrl" target="_blank" rel="noopener" class="btn-primary mt-6">Ver el live en TikTok &#64;{{ l!.tiktokUser }}</a>
        } @else {
          <h1 class="font-display text-4xl sm:text-5xl">Nuestro live de TikTok</h1>
          <p class="mx-auto mt-3 max-w-xl text-ink-soft">
            Ahora no estamos en vivo. Síguenos en TikTok para enterarte del próximo live con lanzamientos y precios especiales.
          </p>
          <a [href]="'https://www.tiktok.com/@' + (l?.tiktokUser ?? 'taylor.la.patrona5')" target="_blank" rel="noopener" class="btn-primary mt-6">Seguir a &#64;{{ l?.tiktokUser ?? 'taylor.la.patrona5' }}</a>
        }
      </div>
    </section>

    <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      @if (l?.active) {
        @if (l!.products.length) {
          <h2 class="font-display text-2xl">Lo que estamos mostrando</h2>
          <ul class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            @for (p of l!.products; track p.id) {
              <li class="card flex gap-4 p-3">
                <a [routerLink]="['/producto', p.slug]" class="shrink-0">
                  <img [src]="p.images[0] | img: 'thumb'" [alt]="p.name" width="120" height="150" class="h-40 w-32 rounded-xl object-cover" />
                </a>
                <div class="flex min-w-0 flex-1 flex-col">
                  <p class="text-xs font-semibold text-ziba-700">N.º {{ p.code }}</p>
                  <a [routerLink]="['/producto', p.slug]" class="font-medium leading-snug hover:text-ziba-800">{{ p.name }}</a>
                  <p class="mt-1">
                    <span class="font-semibold">{{ p.price | soles }}</span>
                    @if (p.regularPrice) { <span class="ml-1.5 text-xs text-ink-soft line-through">{{ p.regularPrice | soles }}</span> }
                  </p>
                  <div class="mt-2 flex flex-wrap gap-1.5" role="radiogroup" [attr.aria-label]="'Color de ' + p.name">
                    @for (c of p.colors; track c.id) {
                      <button type="button" role="radio" [attr.aria-checked]="picked()[p.id] === c.id" [disabled]="c.stock === 0"
                        (click)="pick(p, c)" [title]="c.name + (c.stock === 0 ? ' (agotado)' : '')" [attr.aria-label]="c.name"
                        class="h-7 w-7 rounded-full ring-1 ring-ink/20 transition disabled:opacity-25"
                        [class.ring-2]="picked()[p.id] === c.id" [class.ring-ink]="picked()[p.id] === c.id"
                        [style.background]="c.hex ?? '#ddd'"></button>
                    }
                  </div>
                  <button type="button" class="btn-pink mt-auto py-2" [disabled]="p.totalStock === 0" (click)="add(p)">
                    {{ p.totalStock === 0 ? 'Agotado' : 'Lo quiero' }}
                  </button>
                  @if (feedback()[p.id]; as f) {
                    <p class="mt-1 text-xs text-red-700" role="status">{{ f }}</p>
                  }
                </div>
              </li>
            }
          </ul>
        } @else {
          <p class="text-center text-ink-soft">En un momento aparecerán aquí los productos del live 💕</p>
        }
      } @else {
        <h2 class="font-display text-2xl">Lo nuevo</h2>
        <ul class="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          @for (p of novedades(); track p.id) {
            <li><app-product-card [product]="p" /></li>
          }
        </ul>
      }
    </div>
  `,
})
export class LivePageComponent {
  protected readonly live = inject(LiveService);
  private readonly cart = inject(CartService);
  private readonly catalog = inject(CatalogService);

  protected readonly picked = signal<Record<string, string>>({});
  protected readonly feedback = signal<Record<string, string>>({});

  private readonly products = toSignal(this.catalog.products().pipe(catchError(() => of([] as Product[]))), {
    initialValue: [] as Product[],
  });
  protected readonly novedades = computed(() => this.products().filter((p) => p.isNew).slice(0, 8));

  protected pick(p: Product, c: ProductColor): void {
    this.picked.update((m) => ({ ...m, [p.id]: c.id }));
    this.feedback.update((m) => ({ ...m, [p.id]: '' }));
  }

  protected add(p: Product): void {
    const colorId = this.picked()[p.id];
    const color = p.colors.find((c) => c.id === colorId) ?? p.colors.find((c) => c.stock > 0);
    if (!color) {
      return;
    }
    const error = this.cart.add(p, color);
    this.feedback.update((m) => ({ ...m, [p.id]: error ?? '' }));
    if (!error) {
      this.cart.show();
    }
  }
}
