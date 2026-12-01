import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { ImagePipe, SolesPipe } from '../core/format';

/** Panel lateral del carrito (dialog nativo: atrapa el foco y se cierra con Escape). */
@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink, SolesPipe, ImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md bg-cream p-0 text-ink shadow-2xl backdrop:bg-ink/40"
      aria-labelledby="cart-title"
      (close)="cart.close()"
      (click)="onBackdrop($event)"
    >
      <div class="flex h-full flex-col">
        <div class="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 id="cart-title" class="font-display text-2xl">Tu carrito</h2>
          <button type="button" class="grid h-10 w-10 place-items-center rounded-full hover:bg-ziba-100" (click)="cart.close()" aria-label="Cerrar carrito">
            <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke-linecap="round" /></svg>
          </button>
        </div>

        @if (cart.lines().length === 0) {
          <div class="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p class="font-script text-4xl text-ziba-700">vacío</p>
            <p class="text-sm text-ink-soft">Aún no agregas nada. ¡Mira lo nuevo del catálogo!</p>
            <a routerLink="/" class="btn-primary" (click)="cart.close()">Ver catálogo</a>
          </div>
        } @else {
          <ul class="flex-1 divide-y divide-ink/8 overflow-y-auto px-5">
            @for (line of cart.lines(); track line.colorId) {
              <li class="flex gap-3 py-4">
                <img [src]="line.image | img: 'thumb'" [alt]="line.name" width="80" height="100" class="h-24 w-20 shrink-0 rounded-lg object-cover" />
                <div class="flex min-w-0 flex-1 flex-col">
                  <a [routerLink]="['/producto', line.slug]" (click)="cart.close()" class="truncate font-medium hover:text-ziba-800">{{ line.name }}</a>
                  <p class="flex items-center gap-1.5 text-xs text-ink-soft">
                    <span class="inline-block h-3 w-3 rounded-full ring-1 ring-ink/20" [style.background]="line.colorHex ?? '#ddd'"></span>
                    {{ line.colorName }} · N.º {{ line.code }}
                  </p>
                  <div class="mt-auto flex items-center justify-between pt-2">
                    <div class="flex items-center rounded-full ring-1 ring-ink/15">
                      <button type="button" class="h-8 w-8 rounded-full hover:bg-ziba-100" (click)="cart.setQuantity(line.colorId, line.quantity - 1)" [attr.aria-label]="'Quitar una unidad de ' + line.name">−</button>
                      <span class="w-6 text-center text-sm" aria-live="polite">{{ line.quantity }}</span>
                      <button type="button" class="h-8 w-8 rounded-full hover:bg-ziba-100 disabled:opacity-40" [disabled]="line.quantity >= line.maxQuantity" (click)="cart.setQuantity(line.colorId, line.quantity + 1)" [attr.aria-label]="'Agregar una unidad de ' + line.name">+</button>
                    </div>
                    <span class="text-sm font-semibold">{{ line.price * line.quantity | soles }}</span>
                  </div>
                </div>
              </li>
            }
          </ul>
          <div class="border-t border-ink/10 px-5 py-5">
            <div class="flex items-center justify-between text-lg">
              <span>Total</span>
              <span class="font-semibold">{{ cart.total() | soles }}</span>
            </div>
            <p class="mt-1 text-xs text-ink-soft">El costo de envío se coordina por WhatsApp.</p>
            <button type="button" class="btn-primary mt-4 w-full py-3" (click)="checkout()">Finalizar pedido</button>
            <button type="button" class="mt-2 w-full py-2 text-sm text-ink-soft underline-offset-4 hover:underline" (click)="cart.close()">Seguir comprando</button>
          </div>
        }
      </div>
    </dialog>
  `,
})
export class CartDrawerComponent {
  protected readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const d = this.dialog().nativeElement;
      if (this.cart.open() && !d.open) {
        d.showModal();
      } else if (!this.cart.open() && d.open) {
        d.close();
      }
    });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.cart.close();
    }
  }

  protected checkout(): void {
    this.cart.close();
    void this.router.navigate(['/checkout']);
  }
}
