import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { permisoGuard } from './core/permissions/permiso.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./core/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/layout').then((m) => m.Layout),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'ayuda',
        loadComponent: () => import('./features/ayuda/ayuda').then((m) => m.Ayuda),
      },
      {
        path: 'configuracion',
        loadComponent: () => import('./features/configuracion/configuracion').then((m) => m.Configuracion),
      },
      {
        path: 'usuarios',
        canActivate: [permisoGuard('usuarios.ver')],
        loadComponent: () => import('./features/usuarios/usuarios').then((m) => m.Usuarios),
      },
      {
        path: 'residentes',
        canActivate: [permisoGuard('residentes.ver')],
        loadComponent: () => import('./features/residentes/residentes').then((m) => m.Residentes),
      },
      {
        path: 'residentes/:id',
        canActivate: [permisoGuard('residentes.ver')],
        loadComponent: () => import('./features/residentes/residente-detalle').then((m) => m.ResidenteDetalle),
      },
      {
        path: 'habitaciones',
        canActivate: [permisoGuard('habitaciones.ver')],
        loadComponent: () => import('./features/habitaciones/habitaciones').then((m) => m.Habitaciones),
      },
      {
        path: 'habitaciones/:id',
        canActivate: [permisoGuard('habitaciones.ver')],
        loadComponent: () => import('./features/habitaciones/habitacion-detalle').then((m) => m.HabitacionDetalle),
      },
      {
        path: 'personal',
        canActivate: [permisoGuard('personal.ver')],
        loadComponent: () => import('./features/personal/personal').then((m) => m.PersonalListado),
      },
      {
        path: 'personal/:id',
        canActivate: [permisoGuard('personal.ver')],
        loadComponent: () => import('./features/personal/personal-detalle').then((m) => m.PersonalDetalle),
      },
      {
        path: 'cuidados',
        canActivate: [permisoGuard('cuidados.ver')],
        loadComponent: () => import('./features/cuidados/cuidados').then((m) => m.Cuidados),
      },
      {
        path: 'medicamentos',
        canActivate: [permisoGuard('medicamentos.ver')],
        loadComponent: () => import('./features/medicamentos/medicamentos').then((m) => m.Medicamentos),
      },
      {
        path: 'administracion',
        canActivate: [permisoGuard('administracion.ver')],
        loadComponent: () => import('./features/administracion/administracion').then((m) => m.Administracion),
      },
      {
        path: 'informes',
        canActivate: [permisoGuard('reportes.ver')],
        loadComponent: () => import('./features/informes/informes').then((m) => m.Informes),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
