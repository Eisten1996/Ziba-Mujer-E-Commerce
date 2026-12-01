import { HttpClient, HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

/** Marca una petición del panel: solo esas llevan las credenciales. */
export const ADMIN_REQUEST = new HttpContextToken<boolean>(() => false);

const SESSION_KEY = 'ziba.admin.session';

interface AdminSession {
  username: string;
  authorization: string;
}

/**
 * Sesión del panel con HTTP Basic. Se guarda en sessionStorage: sobrevive a recargar la
 * página y se pierde al cerrar la pestaña. Nunca en localStorage.
 */
@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<AdminSession | null>(read());

  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly username = computed(() => this.session()?.username ?? '');
  readonly authorization = computed(() => this.session()?.authorization ?? null);

  login(username: string, password: string): Observable<void> {
    const authorization = 'Basic ' + btoa(unescape(encodeURIComponent(`${username}:${password}`)));
    return this.http
      .get<{ username: string }>(`${environment.apiUrl}/api/admin/session`, { headers: { Authorization: authorization } })
      .pipe(
        tap((r) => {
          const s = { username: r.username, authorization };
          this.session.set(s);
          write(s);
        }),
        map(() => undefined),
      );
  }

  logout(): void {
    this.session.set(null);
    write(null);
  }
}

export const adminAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AdminAuthService);
  const authorization = auth.authorization();
  if (!authorization || !req.context.get(ADMIN_REQUEST) || !req.url.startsWith(`${environment.apiUrl}/api/`)) {
    return next(req);
  }
  const router = inject(Router);
  return next(req.clone({ setHeaders: { Authorization: authorization } })).pipe(
    catchError((e: unknown) => {
      if (e instanceof HttpErrorResponse && e.status === 401) {
        auth.logout();
        void router.navigate(['/admin/login'], { queryParams: { sesion: 'expirada', returnUrl: router.url } });
      }
      return throwError(() => e);
    }),
  );
};

export const adminAuthGuard: CanActivateFn = (_r, state) =>
  inject(AdminAuthService).isLoggedIn() ||
  inject(Router).createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } });

export function safeReturnUrl(url: string | null): string {
  return url?.startsWith('/admin/') && !url.startsWith('/admin/login') ? url : '/admin';
}

function read(): AdminSession | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null');
    return typeof s?.username === 'string' && typeof s?.authorization === 'string' ? s : null;
  } catch {
    return null;
  }
}

function write(s: AdminSession | null): void {
  try {
    if (s) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // sin sessionStorage la sesión dura hasta recargar
  }
}
