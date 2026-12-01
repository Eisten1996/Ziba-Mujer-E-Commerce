import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject, input, signal } from '@angular/core';
import { FormArray, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CanDeactivateFn, Router, RouterLink } from '@angular/router';
import { ImagePipe, errorMessage } from '../../core/format';
import { CATEGORIES, Category, Product } from '../../core/models';
import { AdminApiService, ProductRequest } from '../admin-api.service';

const MAX_IMAGES = 10;

export const unsavedChangesGuard: CanDeactivateFn<ProductFormComponent> = (c) =>
  !c.hasUnsavedChanges() || confirm('Tienes cambios sin guardar. ¿Salir y descartarlos?');

/** Achica la foto a 1200 px y la convierte a WebP antes de subirla. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto'))), 'image/webp', 0.82),
  );
}

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink, ImagePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/productos" class="inline-block py-2 text-sm text-ink-soft hover:text-ziba-800">← Productos</a>
    <h1 class="mt-1 font-display text-3xl">{{ id() ? 'Editar producto' : 'Nuevo producto' }}</h1>
    @if (code()) { <p class="text-sm text-ink-soft">N.º {{ code() }} en el catálogo (no cambia)</p> }

    @if (loadError()) {
      <div class="card mt-6 p-6"><p>{{ loadError() }}</p></div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="save()" class="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]" novalidate>
        <div class="space-y-6">
          <section class="card space-y-4 p-5">
            <h2 class="font-display text-xl">Datos</h2>
            <div>
              <label class="label" for="name">Nombre</label>
              <input id="name" class="field" formControlName="name" maxlength="120" [attr.aria-invalid]="err('name')" />
              @if (err('name')) { <p class="field-error">El nombre es obligatorio.</p> }
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="category">Categoría</label>
                <select id="category" class="field" formControlName="category">
                  @for (c of categories; track c.value) { <option [value]="c.value">{{ c.label }}</option> }
                </select>
              </div>
              <div>
                <label class="label" for="brand">Marca <span class="font-normal text-ink-soft">(opcional)</span></label>
                <input id="brand" class="field" formControlName="brand" maxlength="60" placeholder="Athena Bag" />
              </div>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="dimensions">Medidas</label>
                <input id="dimensions" class="field" formControlName="dimensions" maxlength="60" placeholder="42 × 13 × 28 cm" />
              </div>
              <div>
                <label class="label" for="includes">Incluye</label>
                <input id="includes" class="field" formControlName="includes" maxlength="150" placeholder="Incluye billetera" />
              </div>
            </div>
            <div>
              <label class="label" for="description">Descripción</label>
              <textarea id="description" class="field" rows="3" formControlName="description" maxlength="600"></textarea>
            </div>
          </section>

          <section class="card space-y-4 p-5">
            <h2 class="font-display text-xl">Precio</h2>
            <div class="grid gap-4 sm:grid-cols-3">
              <div>
                <label class="label" for="price">Precio de venta (S/)</label>
                <input id="price" type="number" min="0.01" step="0.01" class="field" formControlName="price" [attr.aria-invalid]="err('price')" />
                @if (err('price')) { <p class="field-error">Indica un precio mayor que 0.</p> }
              </div>
              <div>
                <label class="label" for="regular">Precio normal (S/)</label>
                <input id="regular" type="number" min="0" step="0.01" class="field" formControlName="regularPrice" placeholder="Para mostrarlo tachado" />
              </div>
              <div>
                <label class="label" for="promo">Promo</label>
                <input id="promo" class="field" formControlName="promoText" maxlength="60" placeholder="2 × S/ 89" />
              </div>
            </div>
            <label class="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" class="h-4 w-4 accent-ziba-700" formControlName="isNew" /> Marcar como <strong>Nuevo lanzamiento</strong>
            </label>
          </section>

          <section class="card p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-xl">Colores y stock</h2>
              <button type="button" class="text-sm text-ziba-800 hover:underline" (click)="addColor()">+ Agregar color</button>
            </div>
            <div formArrayName="colors" class="mt-3 space-y-2">
              @for (c of colors.controls; track c; let i = $index) {
                <div [formGroupName]="i" class="grid grid-cols-[auto_1fr_90px_auto] items-end gap-2">
                  <label class="block">
                    <span class="sr-only">Tono del color {{ i + 1 }}</span>
                    <input type="color" formControlName="hex" class="h-10 w-10 cursor-pointer rounded-lg border border-ink/15 bg-white p-0.5" />
                  </label>
                  <label class="block">
                    <span class="text-xs text-ink-soft">Nombre</span>
                    <input class="field" formControlName="name" maxlength="40" placeholder="Negro" [attr.aria-invalid]="c.controls.name.invalid && (c.controls.name.touched || submitted())" />
                  </label>
                  <label class="block">
                    <span class="text-xs text-ink-soft">Stock</span>
                    <input type="number" min="0" class="field" formControlName="stock" />
                  </label>
                  <button type="button" class="h-10 px-2 text-sm text-red-700 disabled:opacity-30" [disabled]="colors.length === 1" (click)="removeColor(i)" [attr.aria-label]="'Quitar color ' + (i + 1)">Quitar</button>
                </div>
              }
            </div>
          </section>
        </div>

        <div class="space-y-6">
          <section class="card p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-xl">Fotos</h2>
              <span class="text-xs text-ink-soft">{{ images().length }}/{{ maxImages }}</span>
            </div>
            <p class="text-xs text-ink-soft">La primera es la portada. Se comprimen automáticamente.</p>
            <ul class="mt-3 grid grid-cols-3 gap-2">
              @for (url of images(); track url; let i = $index) {
                <li class="group relative">
                  <img [src]="url | img: 'thumb'" [alt]="'Foto ' + (i + 1)" width="120" height="150" class="aspect-[4/5] w-full rounded-xl object-cover" [class.ring-2]="i === 0" [class.ring-ziba-600]="i === 0" />
                  @if (i === 0) { <span class="absolute top-1 left-1 rounded-full bg-white/95 px-2 text-[10px] font-medium">Portada</span> }
                  <div class="absolute inset-x-1 bottom-1 flex justify-between">
                    <button type="button" class="grid h-7 w-7 place-items-center rounded-full bg-white/95 text-xs disabled:opacity-0" [disabled]="i === 0" (click)="move(i, -1)" [attr.aria-label]="'Mover foto ' + (i + 1) + ' antes'">←</button>
                    <button type="button" class="grid h-7 w-7 place-items-center rounded-full bg-white/95 text-xs text-red-700" (click)="removeImage(i)" [attr.aria-label]="'Quitar foto ' + (i + 1)">✕</button>
                    <button type="button" class="grid h-7 w-7 place-items-center rounded-full bg-white/95 text-xs disabled:opacity-0" [disabled]="i === images().length - 1" (click)="move(i, 1)" [attr.aria-label]="'Mover foto ' + (i + 1) + ' después'">→</button>
                  </div>
                </li>
              }
              @if (images().length < maxImages) {
                <li>
                  <label class="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ziba-300 bg-ziba-50 text-center text-xs text-ziba-800 hover:bg-ziba-100">
                    <span class="text-2xl" aria-hidden="true">+</span>
                    {{ uploading() ? 'Subiendo...' : 'Subir fotos' }}
                    <input type="file" accept="image/*" multiple class="sr-only" (change)="upload($event)" [disabled]="uploading()" />
                  </label>
                </li>
              }
            </ul>
            @if (uploadError()) { <p class="field-error mt-2" role="alert">{{ uploadError() }}</p> }
            @if (submitted() && images().length === 0) { <p class="field-error mt-2">Sube al menos una foto.</p> }
          </section>

          @if (error()) { <p class="rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{{ error() }}</p> }

          <div class="flex gap-3">
            <button type="submit" class="btn-primary flex-1 py-3" [disabled]="saving() || uploading()">{{ saving() ? 'Guardando...' : 'Guardar producto' }}</button>
            <a routerLink="/admin/productos" class="btn-outline py-3">Cancelar</a>
          </div>
        </div>
      </form>
    }
  `,
})
export class ProductFormComponent implements OnInit {
  readonly id = input<string>();

  private readonly api = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly categories = CATEGORIES;
  protected readonly maxImages = MAX_IMAGES;
  protected readonly code = signal<number | null>(null);
  protected readonly images = signal<string[]>([]);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly uploadError = signal<string | null>(null);
  protected readonly loadError = signal<string | null>(null);
  private imagesDirty = false;
  private saved = false;

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    category: ['BOLSOS' as Category, Validators.required],
    brand: [''],
    dimensions: [''],
    includes: [''],
    description: [''],
    price: [null as number | null, [Validators.required, Validators.min(0.01)]],
    regularPrice: [null as number | null],
    promoText: [''],
    isNew: [true],
    colors: this.fb.array([this.colorGroup()]),
  });

  protected get colors(): FormArray<ReturnType<ProductFormComponent['colorGroup']>> {
    return this.form.controls.colors;
  }

  ngOnInit(): void {
    const id = this.id();
    if (!id) return;
    this.api.product(id).subscribe({
      next: (p) => this.fill(p),
      error: (e: unknown) =>
        this.loadError.set(e instanceof HttpErrorResponse && e.status === 404 ? 'Este producto no existe.' : errorMessage(e)),
    });
  }

  hasUnsavedChanges(): boolean {
    return !this.saved && (this.form.dirty || this.imagesDirty);
  }

  private colorGroup(c?: { id: string | null; name: string; hex: string | null; stock: number }) {
    return this.fb.group({
      id: [c?.id ?? (null as string | null)],
      name: [c?.name ?? '', [Validators.required, Validators.maxLength(40)]],
      hex: [c?.hex ?? '#2b2627'],
      stock: [c?.stock ?? 1, [Validators.required, Validators.min(0)]],
    });
  }

  private fill(p: Product): void {
    this.code.set(p.code);
    this.colors.clear();
    p.colors.forEach((c) => this.colors.push(this.colorGroup(c)));
    this.form.patchValue({
      name: p.name,
      category: p.category,
      brand: p.brand ?? '',
      dimensions: p.dimensions ?? '',
      includes: p.includes ?? '',
      description: p.description ?? '',
      price: p.price,
      regularPrice: p.regularPrice,
      promoText: p.promoText ?? '',
      isNew: p.isNew,
    });
    this.images.set(p.images);
    this.form.markAsPristine();
  }

  protected err(name: 'name' | 'price'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  protected addColor(): void {
    this.colors.push(this.colorGroup());
    this.form.markAsDirty();
  }

  protected removeColor(i: number): void {
    this.colors.removeAt(i);
    this.form.markAsDirty();
  }

  protected move(i: number, delta: number): void {
    const list = [...this.images()];
    [list[i], list[i + delta]] = [list[i + delta], list[i]];
    this.images.set(list);
    this.imagesDirty = true;
  }

  protected removeImage(i: number): void {
    this.images.update((l) => l.filter((_, k) => k !== i));
    this.imagesDirty = true;
  }

  protected async upload(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []).slice(0, MAX_IMAGES - this.images().length);
    inputEl.value = '';
    if (!files.length) return;
    this.uploading.set(true);
    this.uploadError.set(null);
    for (const file of files) {
      try {
        const blob = await compress(file);
        const res = await new Promise<{ url: string }>((resolve, reject) =>
          this.api.upload(blob).subscribe({ next: resolve, error: reject }),
        );
        this.images.update((l) => [...l, res.url]);
        this.imagesDirty = true;
      } catch (e) {
        this.uploadError.set(`No se pudo subir ${file.name}: ${errorMessage(e, 'formato no válido')}`);
      }
    }
    this.uploading.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.images().length === 0) {
      queueMicrotask(() => this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"], .ng-invalid input')?.focus());
      return;
    }
    const v = this.form.getRawValue();
    const body: ProductRequest = {
      name: v.name,
      category: v.category,
      brand: v.brand || null,
      dimensions: v.dimensions || null,
      includes: v.includes || null,
      description: v.description || null,
      price: Number(v.price),
      regularPrice: v.regularPrice ? Number(v.regularPrice) : null,
      promoText: v.promoText || null,
      isNew: v.isNew,
      colors: v.colors.map((c) => ({ id: c.id, name: c.name, hex: c.hex, stock: Number(c.stock) })),
      images: this.images(),
    };
    this.saving.set(true);
    this.error.set(null);
    const id = this.id();
    (id ? this.api.updateProduct(id, body) : this.api.createProduct(body)).subscribe({
      next: () => {
        this.saved = true;
        void this.router.navigate(['/admin/productos']);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        this.error.set(errorMessage(e, 'No se pudo guardar.'));
      },
    });
  }
}
