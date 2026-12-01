import { Routes } from '@angular/router';
import { StoreLayoutComponent } from './layout/store-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: StoreLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () => import('./store/catalog-page.component').then((m) => m.CatalogPageComponent),
        title: 'Zibá Mujer — Carteras y accesorios',
      },
      {
        path: 'en-vivo',
        loadComponent: () => import('./store/live-page.component').then((m) => m.LivePageComponent),
        title: 'En vivo — Zibá Mujer',
      },
      {
        path: 'producto/:slug',
        loadComponent: () => import('./store/product-page.component').then((m) => m.ProductPageComponent),
      },
      {
        path: 'checkout',
        loadComponent: () => import('./store/checkout-page.component').then((m) => m.CheckoutPageComponent),
        title: 'Finalizar pedido — Zibá Mujer',
      },
      {
        path: 'pedido/:code',
        loadComponent: () => import('./store/order-success.component').then((m) => m.OrderSuccessComponent),
        title: '¡Pedido recibido! — Zibá Mujer',
      },
    ],
  },
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes),
  },
  { path: '**', redirectTo: '' },
];
