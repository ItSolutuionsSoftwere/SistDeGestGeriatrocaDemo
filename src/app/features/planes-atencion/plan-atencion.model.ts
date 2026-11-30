export type EstadoPlanAtencion = 'Borrador' | 'Activo' | 'En revisión' | 'Suspendido' | 'Cerrado';
export type EstadoObjetivo = 'Pendiente' | 'En seguimiento' | 'Cumplido' | 'No aplicable';
export const ESTADOS_PLAN: EstadoPlanAtencion[] = ['Borrador', 'Activo', 'En revisión', 'Suspendido', 'Cerrado'];
export const ESTADOS_OBJETIVO: EstadoObjetivo[] = ['Pendiente', 'En seguimiento', 'Cumplido', 'No aplicable'];

export interface ResponsablePlan {
  uid: string;
  nombre: string;
  rolInterno?: string;
}

export interface ObjetivoAtencion {
  id: string;
  titulo: string;
  descripcion: string;
  estado: EstadoObjetivo;
  fechaRevision?: string;
}

export interface ActividadPlan {
  id: string;
  titulo: string;
  descripcion: string;
  objetivoId: string;
  frecuencia: string;
  responsableUid: string;
  responsableNombre: string;
  activa: boolean;
  agendaActividadId: string;
}

export interface HistorialPlan {
  fecha: string;
  usuarioUid: string;
  usuarioNombre: string;
  accion: string;
  detalle: string;
}

export interface PlanAtencion {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  titulo: string;
  estado: EstadoPlanAtencion;
  objetivos: ObjetivoAtencion[];
  actividades: ActividadPlan[];
  frecuenciaControles: string;
  responsables: ResponsablePlan[];
  profesionalResponsableUid: string;
  profesionalResponsableNombre: string;
  observaciones: string;
  seguimiento: string;
  fechaRevision: string;
  fechaInicio: string;
  historial: HistorialPlan[];
  numeroVersion: number;
  validadoPorUid: string;
  validadoPorNombre: string;
  validadoEn: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

export type DatosPlanAtencion = Pick<
  PlanAtencion,
  | 'residenteId' | 'titulo' | 'objetivos' | 'actividades' | 'frecuenciaControles'
  | 'responsables' | 'profesionalResponsableUid' | 'profesionalResponsableNombre'
  | 'observaciones' | 'seguimiento' | 'fechaRevision' | 'fechaInicio'
>;

export type CambiosPlanAtencion = Partial<Pick<
  PlanAtencion,
  | 'titulo' | 'estado' | 'objetivos' | 'actividades' | 'frecuenciaControles' | 'responsables'
  | 'profesionalResponsableUid' | 'profesionalResponsableNombre' | 'observaciones' | 'seguimiento'
  | 'fechaRevision' | 'fechaInicio'
>>;

export function hoyIso(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function objetivosDesdeLineas(texto: string): ObjetivoAtencion[] {
  return texto.split('\n').map((l) => l.trim()).filter(Boolean).map((titulo, i) => ({
    id: `obj-${Date.now()}-${i}`, titulo, descripcion: '', estado: 'Pendiente',
  }));
}

export function actividadesDesdeLineas(texto: string, frecuencia = 'Según plan'): ActividadPlan[] {
  return texto.split('\n').map((l) => l.trim()).filter(Boolean).map((titulo, i) => ({
    id: `act-${Date.now()}-${i}`, titulo, descripcion: '', objetivoId: '',
    frecuencia, responsableUid: '', responsableNombre: '', activa: true, agendaActividadId: '',
  }));
}

export function validarPlan(datos: DatosPlanAtencion): string | null {
  if (!datos.residenteId) return 'Seleccioná el residente.';
  if (!datos.titulo?.trim()) return 'El título del plan es requerido.';
  if (!Array.isArray(datos.objetivos) || datos.objetivos.length === 0) return 'Indicá al menos un objetivo de atención.';
  if (!datos.frecuenciaControles?.trim()) return 'La frecuencia de controles es requerida.';
  if (!datos.profesionalResponsableUid) return 'Seleccioná el profesional responsable.';
  if (!datos.fechaRevision) return 'La fecha de revisión es requerida.';
  if (!Array.isArray(datos.actividades)) return 'Las actividades de asistencia no son válidas.';
  return null;
}

export const DISCLAIMER_PLAN =
  'Registro de planificación. No genera diagnósticos ni tratamientos automáticos; la decisión es del profesional responsable.';
