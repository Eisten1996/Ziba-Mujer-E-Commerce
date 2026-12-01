import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminAuthService, safeReturnUrl } from './admin-auth';

@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="watercolor grid min-h-dvh place-items-center px-4">
      <form [formGroup]="form" (ngSubmit)="submit()" class="card w-full max-w-sm p-7" novalidate>
        <img src="brand/ziba-logo.webp" alt="Zibá Mujer" width="287" height="312" class="mx-auto h-24 w-auto" />
        <h1 class="mt-4 text-center font-display text-2xl">Panel de la tienda</h1>
        @if (expired) {
          <p class="mt-4 rounded-xl bg-ziba-50 p-3 text-sm text-ziba-900" role="status">Tu sesión expiró. Vuelve a ingresar.</p>
        }
        <div class="mt-6 space-y-4">
          <div>
            <label class="label" for="user">Usuario</label>
            <input id="user" class="field" formControlName="username" autocomplete="username" />
          </div>
          <div>
            <label class="label" for="pass">Contraseña</label>
            <input id="pass" type="password" class="field" formControlName="password" autocomplete="current-password" />
          </div>
        </div>
        @if (error()) {
          <p class="mt-4 text-sm text-red-700" role="alert">{{ error() }}</p>
        }
        <button type="submit" class="btn-primary mt-6 w-full py-3" [disabled]="loading() || form.invalid">
          {{ loading() ? 'Ingresando... (puede tardar si el servidor despierta)' : 'Ingresar' }}
        </button>
      </form>
    </div>
  `,
})
export class AdminLoginComponent {
  private readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly expired = this.route.snapshot.queryParamMap.get('sesion') === 'expirada';
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['admin', Validators.required],
    password: ['', Validators.required],
  });

  protected submit(): void {
    if (this.form.invalid) {
      return;
    }
    const { username, password } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(username, password).subscribe({
      next: () => void this.router.navigateByUrl(safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'))),
      error: (e: unknown) => {
        this.loading.set(false);
        if (e instanceof HttpErrorResponse && e.status === 401) {
          this.error.set('Usuario o contraseña incorrectos.');
          this.form.controls.password.reset();
        } else {
          this.error.set('El servidor no está disponible. Inténtalo de nuevo en un momento.');
        }
      },
    });
  }
}
