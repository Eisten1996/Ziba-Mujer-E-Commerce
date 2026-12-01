import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap, timer } from 'rxjs';
import { CatalogService } from './catalog.service';
import { Live } from './models';

/** Consulta cada 30 s si hay un live en curso, para mostrar el aviso en toda la tienda. */
@Injectable({ providedIn: 'root' })
export class LiveService {
  private readonly catalog = inject(CatalogService);
  readonly live = signal<Live | null>(null);
  private started = false;

  start(destroyRef: DestroyRef): void {
    if (this.started) {
      return;
    }
    this.started = true;
    timer(0, 30_000)
      .pipe(
        switchMap(() => this.catalog.live().pipe(catchError(() => of(null)))),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((live) => {
        if (live) {
          this.live.set(live);
        }
      });
  }
}
