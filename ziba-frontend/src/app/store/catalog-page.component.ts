import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { CatalogService } from '../core/catalog.service';
import { ImagePipe, SolesPipe, normalize } from '../core/format';
import { LiveService } from '../core/live.service';
import { CATEGORIES, Category, Product, categoryLabel } from '../core/models';
import { ProductCardComponent } from './product-card.component';

type Sort = 'nuevos' | 'menor' | 'mayor';
type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ok'; products: Product[] };

@Component({
  selector: 'app-catalog-page',
  imports: [ProductCardComponent, RouterLink, SolesPipe, ImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Portada -->
    <section class="watercolor relative overflow-hidden">
      <div class="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 md:py-16">
        <div>
          <p class="text-sm font-semibold tracking-[0.25em] text-ziba-700 uppercase">Catálogo por unidad</p>
          <h1 class="mt-3 font-display text-4xl leading-tight sm:text-5xl lg:text-6xl">
            Carteras que te acompañan <span class="font-script text-ziba-700">todos los días</span>
          </h1>
          <p class="mt-4 max-w-md text-ink-soft">
            Bolsos, morrales, mochilas, joyería y charms. ¿Lo viste en el live? Búscalo por su número y pídelo aquí.
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <a href="#catalogo" class="btn-primary">Ver catálogo</a>
            <a routerLink="/en-vivo" class="btn-outline">
              <span class="inline-block h-2 w-2 rounded-full" [class]="live.live()?.active ? 'live-dot bg-live' : 'bg-ink/30'" aria-hidden="true"></span>
              {{ live.live()?.active ? 'Estamos en vivo' : 'Nuestro live de TikTok' }}
            </a>
          </div>
        </div>
        <div class="relative mx-auto w-full max-w-sm">
          <img src="brand/ziba-portada.webp" alt="" width="648" height="648" class="w-full rounded-[2rem] shadow-[0_20px_60px_-20px_rgba(201,79,128,0.45)]" fetchpriority="high" />
        </div>
      </div>
    </section>

    <!-- En el live ahora -->
    @if (live.live()?.active && live.live()!.products.length) {
      <section class="border-y border-ink/8 bg-white" aria-labelledby="live-title">
        <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div class="flex items-center justify-between">
            <h2 id="live-title" class="flex items-center gap-2 font-display text-2xl">
              <span class="live-dot h-2.5 w-2.5 rounded-full bg-live" aria-hidden="true"></span> En el live ahora
            </h2>
            <a routerLink="/en-vivo" class="text-sm text-ziba-800 underline-offset-4 hover:underline">Ver todo</a>
          </div>
          <ul class="mt-4 flex gap-4 overflow-x-auto pb-2">
            @for (p of live.live()!.products; track p.id) {
              <li class="w-36 shrink-0">
                <a [routerLink]="['/producto', p.slug]" class="block">
                  <img [src]="p.images[0] | img: 'thumb'" [alt]="p.name" width="144" height="180" class="aspect-[4/5] w-full rounded-xl object-cover" />
                  <p class="mt-1.5 truncate text-xs">N.º {{ p.code }} · {{ p.name }}</p>
                  <p class="text-sm font-semibold">{{ p.price | soles }}</p>
                </a>
              </li>
            }
          </ul>
        </div>
      </section>
    }

    <!-- Catálogo -->
    <section id="catalogo" class="mx-auto max-w-7xl scroll-mt-28 px-4 pt-10 sm:px-6">
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 class="font-display text-3xl">{{ category() ? categoryName(category()!) : 'Todo el catálogo' }}</h2>
          @if (state().status === 'ok') {
            <p class="mt-1 text-sm text-ink-soft" aria-live="polite">{{ filtered().length }} productos</p>
          }
        </div>
        <div class="flex flex-col gap-2 sm:flex-row">
          <label class="relative block sm:w-72">
            <span class="sr-only">Buscar por nombre o número</span>
            <input
              type="search"
              class="field rounded-full pl-10"
              placeholder="Buscar: nombre o N.º del live"
              [value]="query()"
              (input)="setQuery($any($event.target).value)"
            />
            <svg viewBox="0 0 24 24" class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-soft" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" stroke-linecap="round" /></svg>
          </label>
          <label class="sr-only" for="sort">Ordenar</label>
          <select id="sort" class="field rounded-full sm:w-44" [value]="sort()" (change)="sort.set($any($event.target).value)">
            <option value="nuevos">Novedades primero</option>
            <option value="menor">Menor precio</option>
            <option value="mayor">Mayor precio</option>
          </select>
        </div>
      </div>

      <div class="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por categoría">
        <button type="button" (click)="setCategory(null)" [attr.aria-pressed]="!category()"
          class="rounded-full px-4 py-1.5 text-sm transition" [class]="!category() ? 'bg-ink text-white' : 'bg-white ring-1 ring-ink/15 hover:ring-ziba-400'">Todo</button>
        @for (c of categories; track c.value) {
          <button type="button" (click)="setCategory(c.value)" [attr.aria-pressed]="category() === c.value"
            class="rounded-full px-4 py-1.5 text-sm transition" [class]="category() === c.value ? 'bg-ink text-white' : 'bg-white ring-1 ring-ink/15 hover:ring-ziba-400'">{{ c.label }}</button>
        }
        <label class="ml-auto inline-flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" class="h-4 w-4 accent-ziba-700" [checked]="onlyAvailable()" (change)="onlyAvailable.set($any($event.target).checked)" />
          Solo disponibles
        </label>
      </div>

      @switch (state().status) {
        @case ('loading') {
          <ul class="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4" aria-label="Cargando productos">
            @for (i of skeleton; track i) {
              <li class="animate-pulse"><div class="aspect-[4/5] rounded-2xl bg-ziba-100"></div><div class="mt-3 h-4 w-3/4 rounded bg-ziba-100"></div></li>
            }
          </ul>
        }
        @case ('error') {
          <div class="card mt-8 p-8 text-center">
            <p class="text-ink-soft">No pudimos cargar el catálogo. Si es temprano, el servidor puede estar despertando.</p>
            <button type="button" class="btn-primary mt-4" (click)="retry()">Reintentar</button>
          </div>
        }
        @case ('ok') {
          @if (filtered().length) {
            <ul class="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
              @for (p of filtered(); track p.id) {
                <li><app-product-card [product]="p" /></li>
              }
            </ul>
          } @else {
            <div class="card mt-8 p-8 text-center">
              <p class="text-ink-soft">No encontramos productos con ese criterio.</p>
              <button type="button" class="btn-outline mt-4" (click)="clear()">Limpiar filtros</button>
            </div>
          }
        }
      }
    </section>
  `,
})
export class CatalogPageComponent {
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly live = inject(LiveService);
  protected readonly categories = CATEGORIES;
  protected readonly categoryName = categoryLabel;
  protected readonly skeleton = Array.from({ length: 8 }, (_, i) => i);

  private readonly reload = signal(0);
  protected readonly sort = signal<Sort>('nuevos');
  protected readonly onlyAvailable = signal(false);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly category = computed(() => (this.params().get('cat') as Category | null) || null);
  protected readonly query = computed(() => this.params().get('q') ?? '');

  protected readonly state = toSignal(
    toObservable(this.reload).pipe(
      switchMap(() =>
        this.catalog.products().pipe(
          map((products): LoadState => ({ status: 'ok', products })),
          catchError(() => of<LoadState>({ status: 'error' })),
          startWith<LoadState>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as LoadState },
  );

  protected readonly filtered = computed(() => {
    const s = this.state();
    if (s.status !== 'ok') {
      return [];
    }
    const cat = this.category();
    const q = normalize(this.query().trim());
    const code = /^\d+$/.test(q) ? Number(q) : null;
    let list = s.products.filter(
      (p) =>
        (!cat || p.category === cat) &&
        (!this.onlyAvailable() || p.totalStock > 0) &&
        (!q || p.code === code || normalize(`${p.name} ${p.brand ?? ''} ${p.description ?? ''}`).includes(q)),
    );
    const sort = this.sort();
    if (sort !== 'nuevos') {
      list = [...list].sort((a, b) => (sort === 'menor' ? a.price - b.price : b.price - a.price));
    }
    return list;
  });

  protected setCategory(cat: Category | null): void {
    void this.router.navigate([], { queryParams: { cat }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected setQuery(q: string): void {
    void this.router.navigate([], { queryParams: { q: q || null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected clear(): void {
    this.onlyAvailable.set(false);
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  protected retry(): void {
    this.catalog.invalidate();
    this.reload.update((n) => n + 1);
  }
}
