import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ImagePipe, SolesPipe, errorMessage, normalize } from '../../core/format';
import { CATEGORIES, Category, Product, categoryLabel } from '../../core/models';
import { AdminApiService } from '../admin-api.service';
import { ConfirmDialogComponent } from '../shared';

type Filter = 'todos' | 'publicados' | 'ocultos' | 'agotados';

@Component({
  selector: 'app-products-page',
  imports: [RouterLink, SolesPipe, ImagePipe, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <h1 class="font-display text-3xl">Productos</h1>
      <a routerLink="/admin/productos/nuevo" class="btn-primary">+ Nuevo producto</a>
    </div>

    <div class="mt-5 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
      <input type="search" class="field" placeholder="Buscar por nombre o N.º" aria-label="Buscar productos" [value]="query()" (input)="query.set($any($event.target).value)" />
      <select class="field" aria-label="Categoría" (change)="category.set($any($event.target).value)">
        <option value="">Todas las categorías</option>
        @for (c of categories; track c.value) { <option [value]="c.value">{{ c.label }}</option> }
      </select>
      <select class="field" aria-label="Estado" (change)="filter.set($any($event.target).value)">
        <option value="todos">Todos</option>
        <option value="publicados">Publicados</option>
        <option value="ocultos">Ocultos</option>
        <option value="agotados">Agotados</option>
      </select>
    </div>

    @if (notice()) { <p class="mt-4 rounded-xl bg-ziba-50 p-3 text-sm text-ziba-900" role="status">{{ notice() }}</p> }

    @if (loading()) {
      <p class="mt-8 text-ink-soft">Cargando productos...</p>
    } @else if (error()) {
      <div class="card mt-6 p-6"><p>{{ error() }}</p><button class="btn-primary mt-3" (click)="load()">Reintentar</button></div>
    } @else {
      <p class="mt-4 text-xs text-ink-soft">{{ visible().length }} de {{ products().length }} productos</p>
      <ul class="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        @for (p of visible(); track p.id) {
          <li class="card flex gap-3 p-3" [class.opacity-60]="!p.active">
            <a [routerLink]="['/admin/productos', p.id]" class="shrink-0">
              <img [src]="p.images[0] | img: 'thumb'" [alt]="p.name" width="80" height="100" class="h-28 w-22 rounded-xl object-cover" />
            </a>
            <div class="flex min-w-0 flex-1 flex-col">
              <p class="text-xs text-ink-soft">N.º {{ p.code }} · {{ catLabel(p.category) }}</p>
              <a [routerLink]="['/admin/productos', p.id]" class="truncate font-medium hover:text-ziba-800">{{ p.name }}</a>
              <p class="text-sm"><strong>{{ p.price | soles }}</strong>
                @if (p.regularPrice) { <span class="ml-1 text-xs text-ink-soft line-through">{{ p.regularPrice | soles }}</span> }
              </p>
              <p class="mt-1 text-xs" [class]="p.totalStock === 0 ? 'font-semibold text-red-700' : 'text-ink-soft'">
                {{ p.totalStock === 0 ? 'Agotado' : p.totalStock + ' ud. en ' + p.colors.length + (p.colors.length === 1 ? ' color' : ' colores') }}
              </p>
              <div class="mt-auto flex flex-wrap gap-2 pt-2 text-xs">
                @if (p.active) {
                  <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-900">Publicado</span>
                } @else {
                  <span class="rounded-full bg-stone-200 px-2 py-0.5 text-stone-700">Oculto</span>
                }
                @if (p.livePinned) { <span class="rounded-full bg-ink px-2 py-0.5 text-white">En el live</span> }
                <button type="button" class="ml-auto text-ziba-800 hover:underline" (click)="toggle(p)">{{ p.active ? 'Ocultar' : 'Publicar' }}</button>
              </div>
            </div>
          </li>
        }
      </ul>
    }

    <app-confirm-dialog
      [open]="hiding() !== null"
      heading="¿Ocultar este producto?"
      [message]="(hiding()?.name ?? '') + ' dejará de verse en la tienda. Sus pedidos no cambian y podrás publicarlo de nuevo.'"
      confirmLabel="Ocultar"
      (confirmed)="confirmHide()"
      (cancelled)="hiding.set(null)"
    />
  `,
})
export class ProductsPageComponent {
  private readonly api = inject(AdminApiService);
  protected readonly categories = CATEGORIES;
  protected readonly catLabel = categoryLabel;

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly query = signal('');
  protected readonly category = signal<Category | ''>('');
  protected readonly filter = signal<Filter>('todos');
  protected readonly hiding = signal<Product | null>(null);

  protected readonly visible = computed(() => {
    const q = normalize(this.query().trim());
    const cat = this.category();
    const f = this.filter();
    return this.products().filter(
      (p) =>
        (!q || String(p.code) === q || normalize(p.name).includes(q)) &&
        (!cat || p.category === cat) &&
        (f === 'todos' || (f === 'publicados' && p.active) || (f === 'ocultos' && !p.active) || (f === 'agotados' && p.totalStock === 0)),
    );
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.products().subscribe({
      next: (p) => {
        this.products.set(p);
        this.loading.set(false);
      },
      error: (e: unknown) => {
        this.error.set(errorMessage(e, 'No pudimos cargar los productos.'));
        this.loading.set(false);
      },
    });
  }

  protected toggle(p: Product): void {
    if (p.active) {
      this.hiding.set(p);
    } else {
      this.setActive(p, true);
    }
  }

  protected confirmHide(): void {
    const p = this.hiding();
    this.hiding.set(null);
    if (p) this.setActive(p, false);
  }

  private setActive(p: Product, active: boolean): void {
    this.api.setActive(p.id, active).subscribe({
      next: (u) => {
        this.products.update((list) => list.map((x) => (x.id === u.id ? u : x)));
        this.notice.set(`${u.name} ${active ? 'está publicado' : 'quedó oculto'}.`);
      },
      error: (e: unknown) => this.notice.set(errorMessage(e)),
    });
  }
}
