import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CartService } from '../core/cart.service';
import { LiveService } from '../core/live.service';
import { CATEGORIES } from '../core/models';
import { storeWhatsappUrl } from '../core/whatsapp';
import { CartDrawerComponent } from './cart-drawer.component';

@Component({
  selector: 'app-store-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CartDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a href="#contenido" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
      Saltar al contenido
    </a>

    @if (live.live()?.active) {
      <a
        routerLink="/en-vivo"
        class="flex items-center justify-center gap-2 bg-ink px-4 py-2 text-center text-xs font-medium text-white sm:text-sm"
      >
        <span class="live-dot inline-block h-2 w-2 rounded-full bg-live" aria-hidden="true"></span>
        ¡Estamos EN VIVO en TikTok! Mira lo que estamos mostrando y pídelo aquí
        <span aria-hidden="true">→</span>
      </a>
    } @else {
      <p class="bg-ziba-200 px-4 py-1.5 text-center text-xs text-ziba-900">
        Envíos a todo el Perú · Delivery en Lima y Callao · Pagos por Yape, Plin o transferencia
      </p>
    }

    <header class="sticky top-0 z-30 border-b border-ink/8 bg-cream/95 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6">
        <a routerLink="/" class="flex shrink-0 items-center" aria-label="Zibá Mujer, inicio">
          <img src="brand/ziba-logo.webp" alt="Zibá Mujer" width="287" height="312" class="h-12 w-auto sm:h-16" />
        </a>

        <nav aria-label="Categorías" class="hidden items-center gap-6 text-sm lg:flex">
          @for (c of categories; track c.value) {
            <a
              routerLink="/"
              [queryParams]="{ cat: c.value }"
              class="text-ink-soft transition hover:text-ziba-800"
            >{{ c.label }}</a>
          }
        </nav>

        <div class="flex items-center gap-2">
          <a
            routerLink="/en-vivo"
            routerLinkActive="ring-2 ring-ziba-300"
            class="hidden items-center gap-2 rounded-full border border-ink/15 bg-white px-3.5 py-2 text-xs font-medium sm:inline-flex"
          >
            <span
              class="inline-block h-2 w-2 rounded-full"
              [class]="live.live()?.active ? 'live-dot bg-live' : 'bg-ink/30'"
              aria-hidden="true"
            ></span>
            {{ live.live()?.active ? 'En vivo' : 'Live TikTok' }}
          </a>
          <button
            type="button"
            class="relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-ink/10 transition hover:ring-ziba-400"
            (click)="cart.show()"
            [attr.aria-label]="'Abrir carrito, ' + cart.count() + ' productos'"
          >
            <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path d="M6 8h12l-1 12H7L6 8Z" stroke-linejoin="round" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" stroke-linecap="round" />
            </svg>
            @if (cart.count() > 0) {
              <span class="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ziba-700 px-1 text-[11px] font-semibold text-white">
                {{ cart.count() }}
              </span>
            }
          </button>
        </div>
      </div>
      <nav aria-label="Categorías" class="flex gap-2 overflow-x-auto px-4 pb-3 text-sm lg:hidden">
        @for (c of categories; track c.value) {
          <a
            routerLink="/"
            [queryParams]="{ cat: c.value }"
            class="shrink-0 rounded-full border border-ink/10 bg-white px-3 py-1.5 text-ink-soft"
          >{{ c.label }}</a>
        }
      </nav>
    </header>

    <main id="contenido">
      <router-outlet />
    </main>

    <footer class="mt-20 border-t border-ink/8 bg-white">
      <div class="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
        <div>
          <img src="brand/ziba-logo.webp" alt="Zibá Mujer" width="287" height="312" class="h-20 w-auto" loading="lazy" />
          <p class="mt-3 max-w-xs text-sm text-ink-soft">
            Carteras, morrales, mochilas y accesorios para acompañarte todos los días.
          </p>
        </div>
        <div class="text-sm">
          <h2 class="font-display text-lg">Compra fácil</h2>
          <ul class="mt-3 space-y-2 text-ink-soft">
            <li>1. Elige tu cartera y su color</li>
            <li>2. Confirma tu pedido aquí o en el live</li>
            <li>3. Paga por Yape, Plin o transferencia</li>
            <li>4. Recíbela en casa o por agencia</li>
          </ul>
        </div>
        <div class="text-sm">
          <h2 class="font-display text-lg">Síguenos</h2>
          <ul class="mt-3 space-y-2">
            <li>
              <a [href]="'https://www.tiktok.com/@' + (live.live()?.tiktokUser ?? 'taylor.la.patrona5')" target="_blank" rel="noopener" class="text-ziba-800 underline-offset-4 hover:underline">
                TikTok &#64;{{ live.live()?.tiktokUser ?? 'taylor.la.patrona5' }}
              </a>
            </li>
            <li>
              <a [href]="whatsapp" target="_blank" rel="noopener" class="text-ziba-800 underline-offset-4 hover:underline">
                Escríbenos por WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p class="border-t border-ink/8 py-4 text-center text-xs text-ink-soft">© Zibá Mujer</p>
    </footer>

    <app-cart-drawer />
  `,
})
export class StoreLayoutComponent {
  protected readonly cart = inject(CartService);
  protected readonly live = inject(LiveService);
  protected readonly categories = CATEGORIES;
  protected readonly whatsapp = storeWhatsappUrl();

  constructor() {
    this.live.start(inject(DestroyRef));
  }
}
