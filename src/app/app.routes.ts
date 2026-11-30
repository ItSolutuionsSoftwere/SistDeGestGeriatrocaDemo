import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { permisoGuard } from './core/permissions/permiso.guard';
import { portalFamiliaresGuard } from './features/portal-familiares/portal-familiares.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    title: 'Iniciar sesión · IT Solutions Software',
    loadComponent: () => import('./core/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/layout').then((m) => m.Layout),
    children: [
      {
        path: 'dashboard',
        title: 'Dashboard · IT Solutions Software',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'ayuda',
        title: 'Ayuda · IT Solutions Software',
        loadComponent: () => import('./features/ayuda/ayuda').then((m) => m.Ayuda),
      },
      {
        path: 'configuracion',
        title: 'Configuración · IT Solutions Software',
        canActivate: [permisoGuard('configuracion.ver')],
        loadComponent: () => import('./features/configuracion/configuracion').then((m) => m.Configuracion),
      },
      {
        path: 'usuarios',
        title: 'Usuarios · IT Solutions Software',
        canActivate: [permisoGuard('usuarios.ver')],
        loadComponent: () => import('./features/usuarios/usuarios').then((m) => m.Usuarios),
      },
      {
        path: 'residentes',
        title: 'Residentes · IT Solutions Software',
        canActivate: [permisoGuard('residentes.ver')],
        loadComponent: () => import('./features/residentes/residentes').then((m) => m.Residentes),
      },
      {
        path: 'residentes/:id',
        title: 'Detalle del residente · IT Solutions Software',
        canActivate: [permisoGuard('residentes.ver')],
        loadComponent: () => import('./features/residentes/residente-detalle').then((m) => m.ResidenteDetalle),
      },
      {
        path: 'habitaciones',
        title: 'Habitaciones y camas · IT Solutions Software',
        canActivate: [permisoGuard('habitaciones.ver')],
        loadComponent: () => import('./features/habitaciones/habitaciones').then((m) => m.Habitaciones),
      },
      {
        path: 'habitaciones/:id',
        title: 'Detalle de habitación · IT Solutions Software',
        canActivate: [permisoGuard('habitaciones.ver')],
        loadComponent: () => import('./features/habitaciones/habitacion-detalle').then((m) => m.HabitacionDetalle),
      },
      {
        path: 'personal',
        title: 'Personal · IT Solutions Software',
        canActivate: [permisoGuard('personal.ver')],
        loadComponent: () => import('./features/personal/personal').then((m) => m.PersonalListado),
      },
      {
        path: 'personal/:id',
        title: 'Detalle del personal · IT Solutions Software',
        canActivate: [permisoGuard('personal.ver')],
        loadComponent: () => import('./features/personal/personal-detalle').then((m) => m.PersonalDetalle),
      },
      {
        path: 'cuidados',
        title: 'Cuidados · IT Solutions Software',
        canActivate: [permisoGuard('cuidados.ver')],
        loadComponent: () => import('./features/cuidados/cuidados').then((m) => m.Cuidados),
      },
      {
        path: 'planes-atencion',
        title: 'Planes individuales de atención · IT Solutions Software',
        canActivate: [permisoGuard('planes.ver')],
        loadComponent: () => import('./features/planes-atencion/plan-atencion').then((m) => m.PlanAtencionComponent),
      },
      {
        path: 'medicamentos',
        title: 'Medicamentos · IT Solutions Software',
        canActivate: [permisoGuard('medicamentos.ver')],
        loadComponent: () => import('./features/medicamentos/medicamentos').then((m) => m.Medicamentos),
      },
      {
        path: 'administracion',
        title: 'Administración · IT Solutions Software',
        canActivate: [permisoGuard('administracion.ver')],
        loadComponent: () => import('./features/administracion/administracion').then((m) => m.Administracion),
      },
      {
        path: 'informes',
        title: 'Informes · IT Solutions Software',
        canActivate: [permisoGuard('reportes.ver')],
        loadComponent: () => import('./features/informes/informes').then((m) => m.Informes),
      },
      {
        path: 'novedades',
        title: 'Novedades y entrega de turnos · IT Solutions Software',
        canActivate: [permisoGuard('novedades.ver')],
        loadComponent: () => import('./features/novedades/novedades').then((m) => m.Novedades),
      },
      {
        path: 'incidentes',
        title: 'Incidentes, accidentes y emergencias · IT Solutions Software',
        canActivate: [permisoGuard('incidentes.ver')],
        loadComponent: () => import('./features/incidentes/incidentes').then((m) => m.Incidentes),
      },
      {
        path: 'agenda',
        title: 'Agenda integral y alertas · IT Solutions Software',
        canActivate: [permisoGuard('agenda.ver')],
        loadComponent: () => import('./features/agenda/agenda').then((m) => m.Agenda),
      },
      {
        path: 'documentos',
        title: 'Gestión documental · IT Solutions Software',
        canActivate: [permisoGuard('documentos.ver')],
        loadComponent: () => import('./features/documental/documental').then((m) => m.Documental),
      },
      {
        path: 'auditoria',
        title: 'Auditoría y trazabilidad · IT Solutions Software',
        canActivate: [permisoGuard('auditoria.ver')],
        loadComponent: () => import('./features/auditoria/auditoria').then((m) => m.Auditoria),
      },
      {
        path: 'portal-familiares-autorizaciones',
        title: 'Autorizaciones de familiares · IT Solutions Software',
        canActivate: [permisoGuard('portal-familiares.admin')],
        loadComponent: () => import('./features/portal-familiares/autorizaciones-familiares').then((m) => m.AutorizacionesFamiliares),
      },
    ],
  },
  {
    path: 'portal-familiares',
    title: 'Portal de familiares · IT Solutions Software',
    canActivate: [portalFamiliaresGuard],
    loadComponent: () => import('./features/portal-familiares/portal-familiares').then((m) => m.PortalFamiliares),
  },
  { path: '**', redirectTo: 'dashboard' },
];
