import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { CartService } from '../core/cart.service';
import { CatalogService } from '../core/catalog.service';
import { ImagePipe, SolesPipe, discountPercent } from '../core/format';
import { Product, ProductColor, categoryLabel } from '../core/models';
import { storeWhatsappUrl } from '../core/whatsapp';

type State = { status: 'loading' } | { status: 'notfound' } | { status: 'error' } | { status: 'ok'; product: Product };

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, SolesPipe, ImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <a routerLink="/" class="text-sm text-ink-soft hover:text-ziba-800">← Volver al catálogo</a>

      @switch (state().status) {
        @case ('loading') {
          <div class="mt-6 grid animate-pulse gap-8 md:grid-cols-2">
            <div class="aspect-[4/5] rounded-3xl bg-ziba-100"></div>
            <div class="space-y-4"><div class="h-8 w-2/3 rounded bg-ziba-100"></div><div class="h-6 w-1/3 rounded bg-ziba-100"></div></div>
          </div>
        }
        @case ('notfound') {
          <div class="card mt-6 p-10 text-center">
            <h1 class="font-display text-2xl">No encontramos este producto</h1>
            <a routerLink="/" class="btn-primary mt-4">Ver catálogo</a>
          </div>
        }
        @case ('error') {
          <div class="card mt-6 p-10 text-center">
            <p class="text-ink-soft">No pudimos cargar el producto.</p>
            <button type="button" class="btn-primary mt-4" (click)="reload.set(reload() + 1)">Reintentar</button>
          </div>
        }
        @case ('ok') {
          @let p = product()!;
          <div class="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
            <!-- Galería -->
            <div>
              <div class="relative aspect-[4/5] overflow-hidden rounded-3xl bg-ziba-100">
                <img [src]="p.images[activeImage()] | img" [alt]="p.name + ', foto ' + (activeImage() + 1)" width="900" height="1125" class="h-full w-full object-cover" />
                @if (p.livePinned) {
                  <span class="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">
                    <span class="live-dot h-2 w-2 rounded-full bg-live" aria-hidden="true"></span> Mostrándose en el live
                  </span>
                }
              </div>
              @if (p.images.length > 1) {
                <ul class="mt-3 flex gap-2 overflow-x-auto">
                  @for (img of p.images; track $index) {
                    <li>
                      <button type="button" (click)="activeImage.set($index)" [attr.aria-label]="'Ver foto ' + ($index + 1)" [attr.aria-current]="activeImage() === $index"
                        class="block overflow-hidden rounded-xl ring-2 transition" [class]="activeImage() === $index ? 'ring-ziba-700' : 'ring-transparent opacity-70 hover:opacity-100'">
                        <img [src]="img | img: 'thumb'" alt="" width="72" height="90" class="h-24 w-20 object-cover" />
                      </button>
                    </li>
                  }
                </ul>
              }
            </div>

            <!-- Datos -->
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-ziba-700 uppercase">{{ categoryName(p.category) }} · N.º {{ p.code }}</p>
              <h1 class="mt-2 font-display text-3xl leading-tight sm:text-4xl">{{ p.name }}</h1>
              @if (p.brand) {
                <p class="mt-1 text-sm text-ink-soft">{{ p.brand }}</p>
              }
              <div class="mt-4 flex flex-wrap items-baseline gap-3">
                <span class="text-3xl font-semibold">{{ p.price | soles }}</span>
                @if (p.regularPrice) {
                  <span class="text-ink-soft line-through">{{ p.regularPrice | soles }}</span>
                  <span class="rounded-full bg-ziba-100 px-2.5 py-0.5 text-sm font-semibold text-ziba-800">−{{ discount() }}%</span>
                }
              </div>
              @if (p.promoText) {
                <p class="mt-2 inline-block rounded-full bg-ink px-3 py-1 text-sm text-white">{{ p.promoText }}</p>
              }

              @if (!p.active) {
                <p class="mt-6 rounded-xl bg-ziba-50 p-4 text-sm text-ziba-900">Este producto ya no está disponible.</p>
              } @else {
                <fieldset class="mt-6">
                  <legend class="text-sm font-medium">Color: <span class="font-normal text-ink-soft">{{ selectedColor()?.name ?? 'elige uno' }}</span></legend>
                  <div class="mt-2 flex flex-wrap gap-2">
                    @for (c of p.colors; track c.id) {
                      <label class="cursor-pointer" [class.cursor-not-allowed]="c.stock === 0">
                        <input type="radio" name="color" class="peer sr-only" [value]="c.id" [checked]="selectedColor()?.id === c.id" [disabled]="c.stock === 0" (change)="selectColor(c)" />
                        <span class="flex items-center gap-2 rounded-full border border-ink/15 bg-white py-1.5 pr-3.5 pl-1.5 text-sm transition peer-checked:border-ink peer-checked:ring-1 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-ziba-700 peer-disabled:opacity-40">
                          <span class="h-6 w-6 rounded-full ring-1 ring-ink/15" [style.background]="c.hex ?? '#ddd'"></span>
                          {{ c.name }}
                          @if (c.stock === 0) { <span class="text-xs">· agotado</span> }
                          @else if (c.stock <= 2) { <span class="text-xs text-ziba-700">· ¡quedan {{ c.stock }}!</span> }
                        </span>
                      </label>
                    }
                  </div>
                </fieldset>

                <div class="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button type="button" class="btn-primary flex-1 py-3.5 text-base" [disabled]="!selectedColor() || p.totalStock === 0" (click)="add(p)">
                    {{ p.totalStock === 0 ? 'Agotado' : 'Agregar al carrito' }}
                  </button>
                  <a [href]="askUrl()" target="_blank" rel="noopener" class="btn-outline py-3.5">Preguntar por WhatsApp</a>
                </div>
                @if (message()) {
                  <p class="mt-3 text-sm" [class]="messageOk() ? 'text-green-800' : 'text-red-700'" role="status">{{ message() }}</p>
                }
              }

              <dl class="mt-8 divide-y divide-ink/8 border-y border-ink/8 text-sm">
                @if (p.dimensions) {
                  <div class="flex justify-between gap-4 py-3"><dt class="text-ink-soft">Medidas</dt><dd class="text-right">{{ p.dimensions }}</dd></div>
                }
                @if (p.includes) {
                  <div class="flex justify-between gap-4 py-3"><dt class="text-ink-soft">Incluye</dt><dd class="text-right">{{ p.includes }}</dd></div>
                }
                <div class="flex justify-between gap-4 py-3"><dt class="text-ink-soft">Disponibles</dt><dd>{{ p.totalStock }} unidades</dd></div>
              </dl>
              @if (p.description) {
                <p class="mt-6 leading-relaxed text-ink-soft">{{ p.description }}</p>
              }
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class ProductPageComponent {
  readonly slug = input.required<string>();

  private readonly catalog = inject(CatalogService);
  private readonly cart = inject(CartService);
  private readonly title = inject(Title);
  protected readonly categoryName = categoryLabel;

  protected readonly reload = signal(0);
  protected readonly activeImage = signal(0);
  protected readonly selectedColor = signal<ProductColor | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly messageOk = signal(false);

  protected readonly state = toSignal(
    toObservable(computed(() => ({ slug: this.slug(), n: this.reload() }))).pipe(
      switchMap(({ slug }) =>
        this.catalog.product(slug).pipe(
          map((product): State => ({ status: 'ok', product })),
          catchError((e: unknown) => of<State>({ status: e instanceof HttpErrorResponse && e.status === 404 ? 'notfound' : 'error' })),
          startWith<State>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as State },
  );

  protected readonly product = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.product : null;
  });
  protected readonly discount = computed(() => {
    const p = this.product();
    return p ? discountPercent(p.regularPrice, p.price) : null;
  });
  protected readonly askUrl = computed(() =>
    storeWhatsappUrl(`¡Hola Zibá! Me interesa el N.º ${this.product()?.code} ${this.product()?.name} 💕`),
  );

  constructor() {
    effect(() => {
      const p = this.product();
      if (p) {
        this.title.setTitle(`${p.name} — Zibá Mujer`);
        this.activeImage.set(0);
        this.message.set(null);
        this.selectedColor.set(p.colors.find((c) => c.stock > 0) ?? null);
      }
    });
  }

  protected selectColor(c: ProductColor): void {
    this.selectedColor.set(c);
    this.message.set(null);
  }

  protected add(p: Product): void {
    const color = this.selectedColor();
    if (!color) {
      return;
    }
    const error = this.cart.add(p, color);
    this.messageOk.set(!error);
    this.message.set(error ?? `Agregado: ${p.name} (${color.name}).`);
    if (!error) {
      this.cart.show();
    }
  }
}
