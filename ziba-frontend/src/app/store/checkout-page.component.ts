import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { CatalogService } from '../core/catalog.service';
import { ImagePipe, SolesPipe, errorMessage } from '../core/format';
import { DELIVERY_LABEL, DeliveryMethod, Order } from '../core/models';

export const PHONE_PATTERN = /^9\d{8}$/;

@Component({
  selector: 'app-checkout-page',
  imports: [ReactiveFormsModule, RouterLink, SolesPipe, ImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 class="font-display text-3xl sm:text-4xl">Finalizar pedido</h1>

      @if (cart.lines().length === 0) {
        <div class="card mt-6 p-10 text-center">
          <p class="text-ink-soft">Tu carrito está vacío.</p>
          <a routerLink="/" class="btn-primary mt-4">Ver catálogo</a>
        </div>
      } @else {
        <div class="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <form [formGroup]="form" (ngSubmit)="submit()" class="card space-y-5 p-5 sm:p-7" novalidate>
            <fieldset class="space-y-4">
              <legend class="font-display text-xl">Tus datos</legend>
              <div>
                <label class="label" for="name">Nombre y apellido</label>
                <input id="name" class="field" formControlName="customerName" autocomplete="name" maxlength="100" [attr.aria-invalid]="invalid('customerName')" aria-describedby="name-err" />
                @if (invalid('customerName')) { <p id="name-err" class="field-error">Escribe tu nombre.</p> }
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="phone">Celular (WhatsApp)</label>
                  <input id="phone" class="field" formControlName="customerPhone" inputmode="numeric" autocomplete="tel-national" maxlength="9" placeholder="9XXXXXXXX" [attr.aria-invalid]="invalid('customerPhone')" aria-describedby="phone-err" />
                  @if (invalid('customerPhone')) { <p id="phone-err" class="field-error">Ingresa un celular peruano de 9 dígitos que empiece con 9.</p> }
                </div>
                <div>
                  <label class="label" for="tiktok">Usuario de TikTok <span class="font-normal text-ink-soft">(opcional)</span></label>
                  <input id="tiktok" class="field" formControlName="tiktokUser" maxlength="40" placeholder="@tuusuario" />
                </div>
              </div>
            </fieldset>

            <fieldset class="space-y-3">
              <legend class="font-display text-xl">Entrega</legend>
              @for (m of methods; track m) {
                <label class="flex cursor-pointer items-center gap-3 rounded-xl border border-ink/10 bg-white p-3.5 has-[:checked]:border-ziba-600 has-[:checked]:bg-ziba-50">
                  <input type="radio" formControlName="deliveryMethod" [value]="m" class="h-4 w-4 accent-ziba-700" />
                  <span class="text-sm">{{ deliveryLabel[m] }}</span>
                </label>
              }
              @if (form.controls.deliveryMethod.value !== 'RECOJO') {
                <div class="grid gap-4 pt-2 sm:grid-cols-[2fr_1fr]">
                  <div>
                    <label class="label" for="address">{{ form.controls.deliveryMethod.value === 'ENVIO_PROVINCIA' ? 'Agencia y dirección (ej. Shalom Av. ...)' : 'Dirección' }}</label>
                    <input id="address" class="field" formControlName="deliveryAddress" autocomplete="street-address" maxlength="200" [attr.aria-invalid]="addressMissing()" aria-describedby="address-err" />
                    @if (addressMissing()) { <p id="address-err" class="field-error">Indica dónde te lo enviamos.</p> }
                  </div>
                  <div>
                    <label class="label" for="district">{{ form.controls.deliveryMethod.value === 'ENVIO_PROVINCIA' ? 'Ciudad' : 'Distrito' }}</label>
                    <input id="district" class="field" formControlName="district" maxlength="80" />
                  </div>
                </div>
              }
              <div>
                <label class="label" for="notes">Notas <span class="font-normal text-ink-soft">(opcional)</span></label>
                <textarea id="notes" class="field" rows="2" formControlName="notes" maxlength="300" placeholder="Referencia, horario, si es para regalo..."></textarea>
              </div>
            </fieldset>

            @if (error()) {
              <p class="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{{ error() }}</p>
            }

            <button type="submit" class="btn-primary w-full py-3.5 text-base" [disabled]="sending()">
              {{ sending() ? 'Enviando pedido...' : 'Confirmar pedido · ' + (cart.total() | soles) }}
            </button>
            <p class="text-center text-xs text-ink-soft">Al confirmar separamos tu pedido y te llevamos a WhatsApp para coordinar el pago.</p>
          </form>

          <aside class="card h-fit p-5" aria-labelledby="summary-title">
            <h2 id="summary-title" class="font-display text-xl">Resumen</h2>
            <ul class="mt-4 space-y-3">
              @for (l of cart.lines(); track l.colorId) {
                <li class="flex gap-3">
                  <img [src]="l.image | img: 'thumb'" alt="" width="56" height="70" class="h-16 w-14 rounded-lg object-cover" />
                  <div class="min-w-0 flex-1 text-sm">
                    <p class="truncate font-medium">{{ l.name }}</p>
                    <p class="text-ink-soft">{{ l.colorName }} · {{ l.quantity }} ud.</p>
                  </div>
                  <span class="text-sm font-medium">{{ l.price * l.quantity | soles }}</span>
                </li>
              }
            </ul>
            <div class="mt-4 flex justify-between border-t border-ink/10 pt-4 text-lg font-semibold">
              <span>Total</span><span>{{ cart.total() | soles }}</span>
            </div>
            <p class="mt-1 text-xs text-ink-soft">+ envío según destino (te lo confirmamos por WhatsApp)</p>
          </aside>
        </div>
      }
    </div>
  `,
})
export class CheckoutPageComponent {
  protected readonly cart = inject(CartService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly methods: DeliveryMethod[] = ['DELIVERY_LIMA', 'ENVIO_PROVINCIA', 'RECOJO'];
  protected readonly deliveryLabel = DELIVERY_LABEL;
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    customerName: ['', [Validators.required, Validators.maxLength(100)]],
    customerPhone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    tiktokUser: [''],
    deliveryMethod: ['DELIVERY_LIMA' as DeliveryMethod],
    deliveryAddress: [''],
    district: [''],
    notes: [''],
  });

  protected invalid(name: 'customerName' | 'customerPhone'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  protected addressMissing(): boolean {
    const v = this.form.getRawValue();
    return this.submitted() && v.deliveryMethod !== 'RECOJO' && !v.deliveryAddress.trim();
  }

  protected submit(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.addressMissing()) {
      queueMicrotask(() => this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const v = this.form.getRawValue();
    this.sending.set(true);
    this.error.set(null);
    this.catalog
      .createOrder({
        ...v,
        deliveryAddress: v.deliveryMethod === 'RECOJO' ? null : v.deliveryAddress,
        items: this.cart.lines().map((l) => ({ productId: l.productId, colorId: l.colorId, quantity: l.quantity })),
      })
      .subscribe({
        next: (order: Order) => {
          this.cart.clear();
          void this.router.navigate(['/pedido', order.orderCode], { state: { order } });
        },
        error: (e: unknown) => {
          this.sending.set(false);
          this.error.set(errorMessage(e, 'No pudimos registrar tu pedido. Inténtalo de nuevo.'));
        },
      });
  }
}
