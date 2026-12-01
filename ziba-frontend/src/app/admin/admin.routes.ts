import { Routes } from '@angular/router';
import { adminAuthGuard } from './admin-auth';
import { AdminLayoutComponent } from './admin-layout.component';
import { unsavedChangesGuard } from './products/product-form.component';

export const adminRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./admin-login.component').then((m) => m.AdminLoginComponent),
    title: 'Panel — Zibá Mujer',
  },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminAuthGuard],
    children: [
      { path: '', loadComponent: () => import('./dashboard.component').then((m) => m.DashboardComponent), title: 'Resumen — Panel Zibá' },
      { path: 'live', loadComponent: () => import('./live/live-control.component').then((m) => m.LiveControlComponent), title: 'Live — Panel Zibá' },
      { path: 'ordenes', loadComponent: () => import('./orders/orders-page.component').then((m) => m.OrdersPageComponent), title: 'Órdenes — Panel Zibá' },
      { path: 'ordenes/:code', loadComponent: () => import('./orders/order-detail.component').then((m) => m.OrderDetailComponent), title: 'Orden — Panel Zibá' },
      { path: 'productos', loadComponent: () => import('./products/products-page.component').then((m) => m.ProductsPageComponent), title: 'Productos — Panel Zibá' },
      {
        path: 'productos/nuevo',
        loadComponent: () => import('./products/product-form.component').then((m) => m.ProductFormComponent),
        canDeactivate: [unsavedChangesGuard],
        title: 'Nuevo producto — Panel Zibá',
      },
      {
        path: 'productos/:id',
        loadComponent: () => import('./products/product-form.component').then((m) => m.ProductFormComponent),
        canDeactivate: [unsavedChangesGuard],
        title: 'Editar producto — Panel Zibá',
      },
    ],
  },
];
