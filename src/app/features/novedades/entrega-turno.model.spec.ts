import { describe, expect, it } from 'vitest';
import {
  DatosEntregaTurno,
  lineasATareas,
  validarEntrega,
  validarRecepcion,
} from './entrega-turno.model';

const entrega: DatosEntregaTurno = {
  turnoEntregado: 'Mañana',
  turnoRecibido: 'Tarde',
  resumen: 'Turno sin incidentes, controlar la indicación de las 18 h.',
  tareasPendientes: ['Controlar indicación'],
  observacionesEntrega: '',
};

describe('validación de entrega y recepción de turnos', () => {
  it('convierte líneas en tareas e ignora vacías', () => {
    expect(lineasATareas('  Una  \n\n Dos\n')).toEqual(['Una', 'Dos']);
  });

  it('acepta una entrega completa', () => {
    expect(validarEntrega(entrega)).toBeNull();
  });

  it('exige turnos y resumen', () => {
    expect(validarEntrega({ ...entrega, turnoEntregado: '' as DatosEntregaTurno['turnoEntregado'] })).toContain('turno');
    expect(validarEntrega({ ...entrega, turnoRecibido: '' as DatosEntregaTurno['turnoRecibido'] })).toContain('turno');
    expect(validarEntrega({ ...entrega, resumen: '' })).toContain('resumen');
  });

  it('exige observación al confirmar la recepción', () => {
    expect(validarRecepcion({ tareasPendientes: [], observacionesRecepcion: '' })).toContain('observación');
    expect(validarRecepcion({ tareasPendientes: [], observacionesRecepcion: 'Recibido conforme.' })).toBeNull();
  });
});
