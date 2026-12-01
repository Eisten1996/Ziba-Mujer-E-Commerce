import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Pipe, PipeTransform, effect, input, output, viewChild } from '@angular/core';
import { CHANNEL_LABEL, OrderStatus, STATUS_LABEL, SalesChannel } from '../core/models';

const STATUS_CLASS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-100 text-amber-900',
  PAID: 'bg-sky-100 text-sky-900',
  SHIPPED: 'bg-violet-100 text-violet-900',
  DELIVERED: 'bg-emerald-100 text-emerald-900',
  CANCELLED: 'bg-stone-200 text-stone-700',
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap" [class]="cls[status()]">{{ label[status()] }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<OrderStatus>();
  protected readonly cls = STATUS_CLASS;
  protected readonly label = STATUS_LABEL;
}

@Component({
  selector: 'app-channel-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-1 text-xs whitespace-nowrap text-ink-soft">
      @if (channel() === 'TIKTOK_LIVE') { <span class="h-1.5 w-1.5 rounded-full bg-live" aria-hidden="true"></span> }
      {{ label[channel()] }}
    </span>
  `,
})
export class ChannelBadgeComponent {
  readonly channel = input.required<SalesChannel>();
  protected readonly label = CHANNEL_LABEL;
}

/** Fecha en hora de Lima: "01 dic, 14:05" */
@Pipe({ name: 'limaDate' })
export class LimaDatePipe implements PipeTransform {
  private readonly date = new DatePipe('es-PE');
  transform(value: string | null | undefined, format = 'dd/MM/yy HH:mm'): string {
    return value ? (this.date.transform(value, format) ?? '') : '';
  }
}

/** Diálogo de confirmación con <dialog> nativo (foco atrapado, Escape cierra). */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-ink shadow-xl backdrop:bg-ink/40" (close)="onClose()">
      <h2 class="font-display text-xl">{{ heading() }}</h2>
      <p class="mt-2 text-sm text-ink-soft">{{ message() }}</p>
      <div class="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" autofocus class="btn-outline" (click)="cancelled.emit()">Volver</button>
        <button type="button" class="btn" [class]="danger() ? 'bg-red-700 text-white hover:bg-red-800' : 'bg-ink text-white hover:bg-ziba-800'" (click)="confirmed.emit()">{{ confirmLabel() }}</button>
      </div>
    </dialog>
  `,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly danger = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const d = this.dialog().nativeElement;
      if (this.open() && !d.open) d.showModal();
      else if (!this.open() && d.open) d.close();
    });
  }

  protected onClose(): void {
    if (this.open()) this.cancelled.emit();
  }
}
