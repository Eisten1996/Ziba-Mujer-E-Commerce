import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog.service';
import { ImagePipe, SolesPipe, errorMessage, normalize } from '../../core/format';
import { DELIVERY_LABEL, DeliveryMethod, Live, Order, Product } from '../../core/models';
import { customerWhatsappUrl } from '../../core/whatsapp';
import { AdminApiService } from '../admin-api.service';

interface DraftLine {
  product: Product;
  colorId: string;
  quantity: number;
}

/**
 * Consola para el live de TikTok: encender el aviso "en vivo" en la tienda, elegir qué
 * productos se están mostrando y registrar al momento los pedidos que llegan por comentarios.
 */
@Component({
  selector: 'app-live-control',
  imports: [ReactiveFormsModule, RouterLink, SolesPipe, ImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="font-display text-3xl">Live de TikTok</h1>
    <p class="text-sm text-ink-soft">Enciende el live, muestra productos en la tienda y registra pedidos al toque.</p>

    <!-- Estado del live -->
    <section class="mt-6 rounded-2xl p-5" [class]="live()?.active ? 'bg-ink text-white' : 'card'">
      <form [formGroup]="liveForm" (ngSubmit)="toggleLive()" class="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div class="flex items-center gap-3 lg:w-48">
          <span class="h-3.5 w-3.5 rounded-full" [class]="live()?.active ? 'live-dot bg-live' : 'bg-ink/25'" aria-hidden="true"></span>
          <span class="text-lg font-semibold">{{ live()?.active ? 'EN VIVO' : 'Live apagado' }}</span>
        </div>
        <label class="block flex-1">
          <span class="text-xs opacity-80">Título del live (se ve en la tienda)</span>
          <input class="field text-ink" formControlName="title" maxlength="120" placeholder="Lanzamiento de stock 🍒" />
        </label>
        <label class="block lg:w-52">
          <span class="text-xs opacity-80">Cuenta de TikTok (sin &#64;)</span>
          <input class="field text-ink" formControlName="tiktokUser" maxlength="24" />
        </label>
        <button type="submit" class="btn py-3" [class]="live()?.active ? 'bg-white text-ink hover:bg-ziba-100' : 'bg-live text-white hover:brightness-95'" [disabled]="savingLive()">
          {{ live()?.active ? 'Terminar live' : 'Iniciar live' }}
        </button>
      </form>
      @if (live()?.active) {
        <p class="mt-3 text-xs opacity-80">La tienda muestra el aviso “Estamos en vivo” y la página <a routerLink="/en-vivo" target="_blank" class="underline">/en-vivo</a>. Al terminar se quitan los productos fijados.</p>
      }
      @if (liveError()) { <p class="mt-3 text-sm text-red-300" role="alert">{{ liveError() }}</p> }
    </section>

    <div class="mt-6 grid gap-6 xl:grid-cols-[1fr_440px]">
      <!-- Productos en pantalla -->
      <section class="card p-5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-xl">Productos del live</h2>
          <span class="text-xs text-ink-soft">{{ pinnedCount() }} en pantalla</span>
        </div>
        <input type="search" class="field mt-3" placeholder="Busca por N.º o nombre para mostrarlo" aria-label="Buscar producto" [value]="query()" (input)="query.set($any($event.target).value)" />
        @if (loadError()) { <p class="field-error mt-2">{{ loadError() }} <button class="underline" (click)="loadProducts()">Reintentar</button></p> }
        <ul class="mt-3 max-h-[560px] divide-y divide-ink/8 overflow-y-auto">
          @for (p of list(); track p.id) {
            <li class="flex items-center gap-3 py-2.5">
              <img [src]="p.images[0] | img: 'thumb'" alt="" width="48" height="60" class="h-15 w-12 rounded-lg object-cover" />
              <div class="min-w-0 flex-1 text-sm">
                <p class="truncate"><strong>N.º {{ p.code }}</strong> {{ p.name }}</p>
                <p class="truncate text-xs text-ink-soft">
                  {{ p.price | soles }} ·
                  @for (c of p.colors; track c.id; let last = $last) {
                    <span [class.text-red-700]="c.stock === 0">{{ c.name }} {{ c.stock }}</span>{{ last ? '' : ', ' }}
                  }
                </p>
              </div>
              <button type="button" class="shrink-0 text-xs text-ziba-800 hover:underline" (click)="addToDraft(p)" [disabled]="p.totalStock === 0">+ Pedido</button>
              <button type="button" class="shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition"
                [class]="p.livePinned ? 'bg-ink text-white' : 'ring-1 ring-ink/20 hover:ring-ziba-500'"
                [attr.aria-pressed]="p.livePinned" (click)="togglePin(p)" [disabled]="!p.active">
                {{ p.livePinned ? 'En pantalla' : 'Mostrar' }}
              </button>
            </li>
          }
        </ul>
      </section>

      <!-- Pedido rápido -->
      <section class="card h-fit p-5">
        <h2 class="font-display text-xl">Registrar pedido del live</h2>
        @if (created(); as o) {
          <div class="mt-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900" role="status">
            <p>Pedido <a [routerLink]="['/admin/ordenes', o.orderCode]" class="font-semibold underline">{{ o.orderCode }}</a> registrado para {{ o.customerName }} · {{ o.total | soles }}.</p>
            <a [href]="whatsapp(o)" target="_blank" rel="noopener" class="mt-2 inline-block font-medium underline">Enviarle el resumen por WhatsApp</a>
          </div>
        }

        <div class="mt-4">
          <label class="label" for="code">Agregar por N.º</label>
          <div class="flex gap-2">
            <input id="code" type="number" min="1" class="field" placeholder="Ej. 12" [value]="codeInput()" (input)="codeInput.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); addByCode()" />
            <button type="button" class="btn-outline" (click)="addByCode()">Agregar</button>
          </div>
          @if (draftError()) { <p class="field-error">{{ draftError() }}</p> }
        </div>

        @if (draft().length) {
          <ul class="mt-3 space-y-2">
            @for (l of draft(); track $index; let i = $index) {
              <li class="rounded-xl bg-ziba-50 p-2.5 text-sm">
                <div class="flex items-center justify-between gap-2">
                  <span class="truncate"><strong>N.º {{ l.product.code }}</strong> {{ l.product.name }}</span>
                  <button type="button" class="text-xs text-red-700" (click)="removeLine(i)" [attr.aria-label]="'Quitar ' + l.product.name">Quitar</button>
                </div>
                <div class="mt-1.5 flex gap-2">
                  <select class="field py-1.5" [value]="l.colorId" (change)="setLine(i, { colorId: $any($event.target).value })" aria-label="Color">
                    @for (c of l.product.colors; track c.id) { <option [value]="c.id" [disabled]="c.stock === 0">{{ c.name }} ({{ c.stock }})</option> }
                  </select>
                  <input type="number" min="1" max="20" class="field w-20 py-1.5" [value]="l.quantity" (input)="setLine(i, { quantity: +$any($event.target).value })" aria-label="Cantidad" />
                </div>
              </li>
            }
          </ul>
          <p class="mt-2 text-right text-sm">Total: <strong>{{ draftTotal() | soles }}</strong></p>
        }

        <form [formGroup]="orderForm" (ngSubmit)="createOrder()" class="mt-4 space-y-3" novalidate>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block"><span class="label">&#64;TikTok</span><input class="field" formControlName="tiktokUser" placeholder="&#64;usuaria" /></label>
            <label class="block"><span class="label">Celular</span><input class="field" formControlName="customerPhone" inputmode="numeric" maxlength="9" placeholder="9XXXXXXXX" [attr.aria-invalid]="orderSubmitted() && orderForm.controls.customerPhone.invalid" /></label>
          </div>
          <label class="block"><span class="label">Nombre</span><input class="field" formControlName="customerName" maxlength="100" [attr.aria-invalid]="orderSubmitted() && orderForm.controls.customerName.invalid" /></label>
          <label class="block"><span class="label">Entrega</span>
            <select class="field" formControlName="deliveryMethod">
              @for (m of methods; track m) { <option [value]="m">{{ deliveryLabel[m] }}</option> }
            </select>
          </label>
          @if (orderForm.controls.deliveryMethod.value !== 'RECOJO') {
            <div class="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <label class="block"><span class="label">Dirección / agencia</span><input class="field" formControlName="deliveryAddress" maxlength="200" /></label>
              <label class="block"><span class="label">Distrito / ciudad</span><input class="field" formControlName="district" maxlength="80" /></label>
            </div>
          }
          <label class="block"><span class="label">Notas</span><input class="field" formControlName="notes" maxlength="300" placeholder="Pagó con Yape, separar hasta el viernes..." /></label>
          @if (orderError()) { <p class="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{{ orderError() }}</p> }
          <button type="submit" class="btn-pink w-full py-3" [disabled]="savingOrder() || draft().length === 0">
            {{ savingOrder() ? 'Registrando...' : 'Registrar pedido' }}
          </button>
          <p class="text-xs text-ink-soft">Se descuenta el stock al registrar, así nadie más se lleva la última unidad.</p>
        </form>
      </section>
    </div>
  `,
})
export class LiveControlComponent {
  private readonly api = inject(AdminApiService);
  private readonly catalog = inject(CatalogService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly methods: DeliveryMethod[] = ['DELIVERY_LIMA', 'ENVIO_PROVINCIA', 'RECOJO'];
  protected readonly deliveryLabel = DELIVERY_LABEL;

  protected readonly live = signal<Live | null>(null);
  protected readonly products = signal<Product[]>([]);
  protected readonly query = signal('');
  protected readonly savingLive = signal(false);
  protected readonly liveError = signal<string | null>(null);
  protected readonly loadError = signal<string | null>(null);

  protected readonly codeInput = signal('');
  protected readonly draft = signal<DraftLine[]>([]);
  protected readonly draftError = signal<string | null>(null);
  protected readonly savingOrder = signal(false);
  protected readonly orderError = signal<string | null>(null);
  protected readonly orderSubmitted = signal(false);
  protected readonly created = signal<Order | null>(null);

  protected readonly liveForm = this.fb.group({
    title: [''],
    tiktokUser: ['taylor.la.patrona5',[Validators.required, Validators.pattern(/^[A-Za-z0-9_.]{2,24}$/)]],
  });

  protected readonly orderForm = this.fb.group({
    tiktokUser: [''],
    customerPhone: ['', [Validators.required, Validators.pattern(/^9\d{8}$/)]],
    customerName: ['', Validators.required],
    deliveryMethod: ['DELIVERY_LIMA' as DeliveryMethod],
    deliveryAddress: [''],
    district: [''],
    notes: [''],
  });

  protected readonly pinnedCount = computed(() => this.products().filter((p) => p.livePinned).length);
  protected readonly list = computed(() => {
    const q = normalize(this.query().trim());
    const items = this.products().filter((p) => p.active && (!q || String(p.code) === q || normalize(p.name).includes(q)));
    return [...items].sort((a, b) => Number(b.livePinned) - Number(a.livePinned) || a.code - b.code);
  });
  protected readonly draftTotal = computed(() => this.draft().reduce((t, l) => t + l.product.price * l.quantity, 0));

  constructor() {
    this.catalog.live().subscribe({
      next: (l) => {
        this.live.set(l);
        this.liveForm.patchValue({ title: l.title ?? '', tiktokUser: l.tiktokUser });
      },
    });
    this.loadProducts();
  }

  protected loadProducts(): void {
    this.loadError.set(null);
    this.api.products().subscribe({
      next: (p) => this.products.set(p),
      error: (e: unknown) => this.loadError.set(errorMessage(e, 'No se pudieron cargar los productos.')),
    });
  }

  protected toggleLive(): void {
    if (this.liveForm.invalid) {
      this.liveError.set('Revisa la cuenta de TikTok: sin @, solo letras, números, punto y guion bajo.');
      return;
    }
    const v = this.liveForm.getRawValue();
    const active = !this.live()?.active;
    this.savingLive.set(true);
    this.liveError.set(null);
    this.api.updateLive({ active, title: v.title || null, tiktokUser: v.tiktokUser }).subscribe({
      next: (l) => {
        this.live.set(l);
        this.savingLive.set(false);
        if (!active) {
          this.products.update((list) => list.map((p) => ({ ...p, livePinned: false })));
        }
      },
      error: (e: unknown) => {
        this.savingLive.set(false);
        this.liveError.set(errorMessage(e));
      },
    });
  }

  protected togglePin(p: Product): void {
    this.api.setLivePinned(p.id, !p.livePinned).subscribe({
      next: (u) => this.products.update((list) => list.map((x) => (x.id === u.id ? u : x))),
      error: (e: unknown) => this.liveError.set(errorMessage(e)),
    });
  }

  protected addByCode(): void {
    const code = Number(this.codeInput());
    const p = this.products().find((x) => x.code === code && x.active);
    if (!p) {
      this.draftError.set(`No hay un producto publicado con el N.º ${this.codeInput() || '—'}.`);
      return;
    }
    this.addToDraft(p);
    this.codeInput.set('');
  }

  protected addToDraft(p: Product): void {
    const color = p.colors.find((c) => c.stock > 0);
    if (!color) {
      this.draftError.set(`${p.name} está agotado.`);
      return;
    }
    this.draftError.set(null);
    this.created.set(null);
    this.draft.update((d) => [...d, { product: p, colorId: color.id, quantity: 1 }]);
  }

  protected setLine(i: number, change: Partial<DraftLine>): void {
    this.draft.update((d) => d.map((l, k) => (k === i ? { ...l, ...change } : l)));
  }

  protected removeLine(i: number): void {
    this.draft.update((d) => d.filter((_, k) => k !== i));
  }

  protected whatsapp(o: Order): string {
    return customerWhatsappUrl(o);
  }

  protected createOrder(): void {
    this.orderSubmitted.set(true);
    if (this.orderForm.invalid) {
      this.orderError.set('Completa el nombre y un celular de 9 dígitos que empiece con 9.');
      return;
    }
    const v = this.orderForm.getRawValue();
    if (v.deliveryMethod !== 'RECOJO' && !v.deliveryAddress.trim()) {
      this.orderError.set('Indica la dirección o la agencia de envío.');
      return;
    }
    this.savingOrder.set(true);
    this.orderError.set(null);
    this.api
      .createOrder({
        ...v,
        deliveryAddress: v.deliveryMethod === 'RECOJO' ? null : v.deliveryAddress,
        channel: 'TIKTOK_LIVE',
        items: this.draft().map((l) => ({ productId: l.product.id, colorId: l.colorId, quantity: l.quantity || 1 })),
      })
      .subscribe({
        next: (o) => {
          this.created.set(o);
          this.savingOrder.set(false);
          this.orderSubmitted.set(false);
          this.draft.set([]);
          this.orderForm.reset();
          this.loadProducts();
        },
        error: (e: unknown) => {
          this.savingOrder.set(false);
          this.orderError.set(errorMessage(e, 'No se pudo registrar el pedido.'));
          this.loadProducts();
        },
      });
  }
}
