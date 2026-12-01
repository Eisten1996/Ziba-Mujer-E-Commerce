import { HttpErrorResponse } from '@angular/common/http';
import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../environments/environment';

/** 85 → "S/ 85.00" */
export function formatSoles(amount: number): string {
  return `S/ ${amount.toFixed(2)}`;
}

@Pipe({ name: 'soles' })
export class SolesPipe implements PipeTransform {
  transform(amount: number | null | undefined): string {
    return amount == null ? '' : formatSoles(amount);
  }
}

/**
 * Las fotos del catálogo inicial viven en el frontend (/products/...), las subidas desde
 * el panel en la API (/api/media/...).
 */
export function imageUrl(url: string | null | undefined): string {
  if (!url) {
    return 'brand/ziba-portada.webp';
  }
  if (url.startsWith('/api/')) {
    return environment.apiUrl + url;
  }
  return url.startsWith('/') ? url.slice(1) : url;
}

/** Versión liviana para grillas: /products/x-0.webp → /products/x-0-sm.webp */
export function thumbUrl(url: string | null | undefined): string {
  if (url?.startsWith('/products/') && url.endsWith('.webp')) {
    return imageUrl(url.replace(/\.webp$/, '-sm.webp'));
  }
  return imageUrl(url);
}

@Pipe({ name: 'img' })
export class ImagePipe implements PipeTransform {
  transform(url: string | null | undefined, size: 'full' | 'thumb' = 'full'): string {
    return size === 'thumb' ? thumbUrl(url) : imageUrl(url);
  }
}

/** Mensaje legible de un error del backend. */
export function errorMessage(err: unknown, fallback = 'Algo salió mal. Inténtalo de nuevo.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    }
    const msg = (err.error as { message?: string } | null)?.message;
    if (msg) {
      return msg;
    }
  }
  return fallback;
}

/** Quita tildes y pasa a minúsculas para buscar sin importar acentos. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function discountPercent(regular: number | null, price: number): number | null {
  return regular && regular > price ? Math.round((1 - price / regular) * 100) : null;
}
