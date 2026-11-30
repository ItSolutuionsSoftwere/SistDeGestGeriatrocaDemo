import { describe, expect, it } from 'vitest';
import { DatosIncidente, validarIncidente } from './incidente.model';

const datos: DatosIncidente = {
  residenteId: 'residente-1',
  residenteNombre: 'Pérez, Juan',
  fecha: '2026-11-30',
  hora: '10:30',
  lugar: 'Dormitorio 3',
  tipo: 'Caída',
  descripcion: 'Caída desde la cama sin pérdida de conocimiento.',
  intervinientes: ['Enfermería'],
  testigos: '',
  medidasTomadas: 'Se evalúa al residente y se avisa al médico de guardia.',
  familiaresNotificados: false,
  familiaresDetalle: '',
  profesionalUid: '',
  profesionalNombre: '',
  derivacionMedica: false,
  derivacionDetalle: '',
  derivacionDestino: '',
  seguimiento: '',
  prioridad: 'Alta',
  estado: 'Abierto',
};

describe('validación de incidentes', () => {
  it('acepta un incidente completo', () => {
    expect(validarIncidente(datos)).toBeNull();
  });

  it('exige residente, tipo, prioridad, lugar, descripción y medidas', () => {
    expect(validarIncidente({ ...datos, residenteId: '' })).toContain('residente');
    expect(validarIncidente({ ...datos, tipo: '' as DatosIncidente['tipo'] })).toContain('tipo');
    expect(validarIncidente({ ...datos, prioridad: '' as DatosIncidente['prioridad'] })).toContain('prioridad');
    expect(validarIncidente({ ...datos, lugar: '' })).toContain('lugar');
    expect(validarIncidente({ ...datos, descripcion: '' })).toContain('descripción');
    expect(validarIncidente({ ...datos, medidasTomadas: '' })).toContain('medidas');
  });

  it('exige detalle cuando hay derivación o comunicación familiar', () => {
    expect(validarIncidente({ ...datos, derivacionMedica: true })).toContain('derivación');
    expect(validarIncidente({ ...datos, familiaresNotificados: true })).toContain('familia');
    expect(validarIncidente({
      ...datos,
      derivacionMedica: true,
      derivacionDetalle: 'Traslado a guardia.',
      familiaresNotificados: true,
      familiaresDetalle: 'Se avistó por teléfono.',
    })).toBeNull();
  });
});
