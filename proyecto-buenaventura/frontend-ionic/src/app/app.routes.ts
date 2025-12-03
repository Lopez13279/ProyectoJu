import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { AuthGuard } from './core/guards/auth.guard';

export const appRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage)
  },
  {
    path: 'mapa-publico',
    loadComponent: () => import('./pages/mapa-publico/mapa-publico.page').then((m) => m.MapaPublicoPage)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: 'dashboard',
    canActivate: [() => inject(AuthGuard).canActivate()],
    loadComponent: () => import('./pages/dashboard/dashboard.page').then((m) => m.DashboardPage)
  },
  {
    path: 'rutas',
    canActivate: [() => inject(AuthGuard).canActivate()],
    loadComponent: () => import('./pages/rutas/rutas.page').then((m) => m.RutasPage)
  },
  {
    path: 'recorridos',
    canActivate: [() => inject(AuthGuard).canActivate()],
    loadComponent: () => import('./pages/recorridos/recorridos.page').then((m) => m.RecorridosPage)
  },
  {
    path: 'historial',
    canActivate: [() => inject(AuthGuard).canActivate()],
    loadComponent: () => import('./pages/historial/historial.page').then((m) => m.HistorialPage)
  },
  {
    path: 'mapa',
    loadComponent: () => import('./pages/mapa/mapa.page').then((m) => m.MapaPage)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
