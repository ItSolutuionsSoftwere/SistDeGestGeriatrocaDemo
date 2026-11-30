import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import { CuidadosService } from '../cuidados/cuidados.service';
import { TurnoCuidado } from '../cuidados/cuidado.model';
import { AgendaService } from '../agenda/agenda.service';
import { Actividad } from '../agenda/actividad.model';
import { RegistroCuidado } from '../cuidados/cuidado.model';
import {
  ActividadPlan, CambiosPlanAtencion, DatosPlanAtencion, HistorialPlan, PlanAtencion, hoyIso,
} from './plan-atencion.model';

@Injectable({ providedIn: 'root' })
export class PlanAtencionService {
  private readonly auth = inject(AuthService);
  private readonly cuidados = inject(CuidadosService);
  private readonly agenda = inject(AgendaService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  private get usuario(): { uid: string; nombre: string; rol: string } {
    const u = this.auth.usuario();
    return { uid: u?.uid ?? '', nombre: u?.nombre || u?.email || '', rol: u?.rol ?? '' };
  }

  puedeGestionar(): boolean {
    return this.auth.tienePermiso('planes.editar') &&
      (this.usuario.rol === 'Profesional' || this.usuario.rol === 'Administrador');
  }

  nuevoId(): string {
    return doc(collection(db, 'planesAtencion')).id;
  }

  async listar(): Promise<PlanAtencion[]> {
    const q = query(collection(db, 'planesAtencion'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PlanAtencion)
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  async listarCuidados(): Promise<RegistroCuidado[]> {
    return this.cuidados.listar();
  }

  async listarAgenda(): Promise<Actividad[]> {
    return this.agenda.listar();
  }

  async crear(datos: DatosPlanAtencion, id: string, residenteNombre: string): Promise<void> {
    const { uid, nombre } = this.usuario;
    const ahora = new Date().toISOString();
    const historial: HistorialPlan[] = [{ fecha: ahora, usuarioUid: uid, usuarioNombre: nombre, accion: 'Creación', detalle: 'Plan individual creado.' }];
    await setDoc(doc(db, 'planesAtencion', id), {
      ...datos,
      id, residenciaId: this.residenciaId, residenteNombre,
      estado: 'Borrador',
      numeroVersion: 1,
      historial,
      validadoPorUid: '', validadoPorNombre: '', validadoEn: '',
      createdAt: ahora, updatedAt: ahora, updatedBy: uid,
    });
  }

  async actualizar(id: string, cambios: CambiosPlanAtencion): Promise<void> {
    const referencia = doc(db, 'planesAtencion', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'El plan');
    const anterior = snap.data() ?? {};
    const { uid, nombre } = this.usuario;
    const ahora = new Date().toISOString();
    const version = Number(anterior['numeroVersion'] ?? 1) + 1;
    const historial = Array.isArray(anterior['historial']) ? anterior['historial'] : [];
    await updateDoc(referencia, {
      ...cambios,
      numeroVersion: version,
      historial: [...historial, { fecha: ahora, usuarioUid: uid, usuarioNombre: nombre, accion: 'Actualización', detalle: Object.keys(cambios).join(', ') || 'Datos actualizados.' }],
      updatedAt: ahora, updatedBy: uid,
    });
  }

  async validar(id: string): Promise<void> {
    const referencia = doc(db, 'planesAtencion', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'El plan');
    const { uid, nombre, rol } = this.usuario;
    if (rol !== 'Profesional' && rol !== 'Administrador') throw new Error('Solo un profesional responsable puede validar el plan.');
    if (!this.auth.tienePermiso('planes.validar')) throw new Error('No tenés permiso para validar planes.');
    const anterior = snap.data() ?? {};
    const ahora = new Date().toISOString();
    const version = Number(anterior['numeroVersion'] ?? 1) + 1;
    const historial = Array.isArray(anterior['historial']) ? anterior['historial'] : [];
    await updateDoc(referencia, {
      estado: 'Activo',
      validadoPorUid: uid, validadoPorNombre: nombre, validadoEn: ahora,
      numeroVersion: version,
      historial: [...historial, { fecha: ahora, usuarioUid: uid, usuarioNombre: nombre, accion: 'Validación', detalle: 'Plan validado por profesional responsable.' }],
      updatedAt: ahora, updatedBy: uid,
    });
  }

  async cambiarEstado(id: string, estado: PlanAtencion['estado']): Promise<void> {
    await this.actualizar(id, { estado });
  }

  /** Genera tareas en la agenda existente, sin duplicar módulo ni inventar contenido clínico. */
  async generarTareasAgenda(plan: PlanAtencion): Promise<number> {
    const { uid, nombre } = this.usuario;
    let creadas = 0;
    const actividades = [...plan.actividades];
    for (let i = 0; i < actividades.length; i++) {
      const actividad = actividades[i];
      if (!actividad.activa || actividad.agendaActividadId) continue;
      const id = this.agenda.nuevoId();
      const datos = {
        titulo: `[Plan] ${actividad.titulo}`,
        tipo: 'Otra',
        fecha: plan.fechaRevision || hoyIso(),
        hora: '09:00',
        descripcion: actividad.descripcion || `Plan ${plan.titulo}. No sustituye criterio profesional.`,
        residenteId: plan.residenteId,
        residenteNombre: plan.residenteNombre,
        responsableUid: actividad.responsableUid || plan.profesionalResponsableUid || uid,
        responsableNombre: actividad.responsableNombre || plan.profesionalResponsableNombre || nombre,
        diasAnticipacion: 1,
        estadoAlerta: 'Pendiente',
        origenPlanId: plan.id,
        planActividadId: actividad.id,
      };
      await this.agenda.crear(datos as Parameters<AgendaService['crear']>[0], id);
      actividades[i] = { ...actividad, agendaActividadId: id };
      creadas++;
    }
    if (creadas) await this.actualizar(plan.id, { actividades });
    return creadas;
  }

  /** Registro diario vinculado; no calcula diagnóstico ni tratamiento. */
  async registrarCumplimiento(plan: PlanAtencion, actividad: ActividadPlan, observaciones: string): Promise<void> {
    const ahora = new Date();
    const dos = (n: number) => String(n).padStart(2, '0');
    const fecha = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`;
    const turno: TurnoCuidado = ahora.getHours() < 12 ? 'Mañana' : ahora.getHours() < 18 ? 'Tarde' : 'Noche';
    await this.cuidados.crear({
      residenteId: plan.residenteId,
      tipo: 'Control diario',
      fecha, turno,
      observaciones: observaciones.trim() || `Cumplimiento registrado: ${actividad.titulo}`,
      evolucion: '',
      origen: 'plan-atencion',
      planId: plan.id,
      planActividadId: actividad.id,
    }, plan.residenteNombre);
  }
}
