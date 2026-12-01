import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminAuthService } from './admin-auth';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh bg-ziba-50/60 lg:grid lg:grid-cols-[240px_1fr]">
      <aside class="border-b border-ink/8 bg-white lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-b-0">
        <div class="flex items-center justify-between gap-3 px-4 py-3 lg:flex-col lg:items-start lg:px-5 lg:py-6">
          <a routerLink="/admin" class="flex items-center gap-3">
            <img src="brand/ziba-logo.webp" alt="Zibá Mujer" width="287" height="312" class="h-10 w-auto lg:h-16" />
            <span class="text-xs font-semibold tracking-[0.2em] text-ziba-700 uppercase">Panel</span>
          </a>
          <button type="button" class="text-sm text-ink-soft hover:text-ziba-800 lg:hidden" (click)="logout()">Salir</button>
        </div>
        <nav aria-label="Panel" class="flex gap-1 overflow-x-auto px-3 pb-3 text-sm lg:flex-col lg:px-3">
          @for (item of nav; track item.path) {
            <a [routerLink]="item.path" routerLinkActive="bg-ink !text-white" [routerLinkActiveOptions]="{ exact: item.exact }"
              class="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-ink-soft transition hover:bg-ziba-100 hover:text-ink">
              <span aria-hidden="true">{{ item.icon }}</span>{{ item.label }}
            </a>
          }
          <a routerLink="/" target="_blank" class="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-ink-soft hover:bg-ziba-100 lg:mt-6">
            <span aria-hidden="true">↗</span>Ver tienda
          </a>
        </nav>
        <div class="absolute bottom-0 hidden w-[240px] border-t border-ink/8 p-5 text-sm lg:block">
          <p class="text-ink-soft">Sesión: <strong class="text-ink">{{ auth.username() }}</strong></p>
          <button type="button" class="mt-2 text-ziba-800 hover:underline" (click)="logout()">Cerrar sesión</button>
        </div>
      </aside>
      <main class="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        <router-outlet />
      </main>
    </div>
  `,
})
export class AdminLayoutComponent {
  protected readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);
  protected readonly nav = [
    { path: '/admin', label: 'Resumen', icon: '◐', exact: true },
    { path: '/admin/live', label: 'Live TikTok', icon: '●', exact: false },
    { path: '/admin/ordenes', label: 'Órdenes', icon: '☰', exact: false },
    { path: '/admin/productos', label: 'Productos', icon: '◇', exact: false },
  ];

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/admin/login']);
  }
}
