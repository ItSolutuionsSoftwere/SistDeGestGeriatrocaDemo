import { describe, expect, it } from 'vitest';
import {
  DatosHoraDesarrollo,
  RegistroHoraDesarrollo,
  duracionEntreHoras,
  esDuplicado,
  filtrarRegistros,
  formatearCronometro,
  formatearDuracion,
  minutosRegistro,
  totalizarPor,
  validarHoraDesarrollo,
  valorEstimado,
} from './hora-desarrollo.model';

function registro(parcial: Partial<RegistroHoraDesarrollo> = {}): RegistroHoraDesarrollo {
  return {
    id: '1',
    residenciaId: 'residencia-demo',
    proyecto: 'Gestión Comercial',
    fecha: '2026-11-28',
    horaInicio: '09:00',
    horaFin: '11:30',
    modulo: 'Ventas',
    actividad: 'Desarrollo',
    descripcion: ' Alta de clientes ',
    horas: 2,
    minutos: 30,
    observaciones: '',
    estado: 'Finalizado',
    cargaHistorica: false,
    autorUid: 'uid-1',
    autorNombre: 'IT Solutions',
    createdAt: '2026-11-28T12:00:00.000Z',
    ...parcial,
  };
}

const datos: DatosHoraDesarrollo = {
  proyecto: 'Gestión Comercial',
  fecha: '2026-11-28',
  horaInicio: '09:00',
  horaFin: '11:30',
  modulo: 'Ventas',
  actividad: 'Desarrollo',
  descripcion: 'Alta de clientes',
  horas: 2,
  minutos: 30,
  observaciones: '',
};

describe('cálculos del registro de horas de desarrollo', () => {
  it('calcula la duración entre horarios y rechaza rangos inválidos', () => {
    expect(duracionEntreHoras('09:30', '11:00')).toEqual({ horas: 1, minutos: 30 });
    expect(duracionEntreHoras('11:00', '09:30')).toBeNull();
    expect(duracionEntreHoras('25:00', '26:00')).toBeNull();
    expect(formatearDuracion(150)).toBe('2 h 30 min');
    expect(formatearCronometro(3661000)).toBe('01:01:01');
  });

  it('no suma registros en curso ni cargas históricas pendientes', () => {
    expect(minutosRegistro(registro())).toBe(150);
    expect(minutosRegistro(registro({ estado: 'En curso' }))).toBe(0);
    expect(minutosRegistro(registro({ cargaHistorica: true, estado: 'En curso', horas: 0 }))).toBe(0);
  });

  it('calcula el valor estimativo sin generar operaciones comerciales', () => {
    expect(valorEstimado(180 * 60, 40000)).toBe(7200000);
    expect(valorEstimado(0, 40000)).toBe(0);
  });

  it('totaliza por proyecto, módulo y actividad', () => {
    const registros = [
      registro(),
      registro({ id: '2', proyecto: 'Geriátrico', modulo: 'Cuidados', actividad: 'Mantenimiento', horas: 1, minutos: 0 }),
      registro({ id: '3', actividad: 'Desarrollo', horas: 0, minutos: 45 }),
    ];
    expect(totalizarPor(registros, 'proyecto')[0]).toEqual({ clave: 'Gestión Comercial', minutos: 195 });
    expect(totalizarPor(registros, 'actividad').find((i) => i.clave === 'Mantenimiento')?.minutos).toBe(60);
  });

  it('filtra por proyecto, fecha, módulo y actividad', () => {
    const registros = [registro(), registro({ id: '2', proyecto: 'Otro', fecha: '2026-11-27' })];
    expect(filtrarRegistros(registros, {
      proyecto: 'Gestión Comercial', desde: '', hasta: '', modulo: '', actividad: '',
    })).toHaveLength(1);
    expect(filtrarRegistros(registros, {
      proyecto: '', desde: '2026-11-28', hasta: '2026-11-28', modulo: '', actividad: '',
    })).toHaveLength(1);
  });

  it('detecta duplicados e ignora el registro que se está editando', () => {
    expect(esDuplicado([registro()], datos)).toBe(true);
    expect(esDuplicado([registro()], datos, '1')).toBe(false);
  });

  it('valida los campos obligatorios', () => {
    expect(validarHoraDesarrollo(datos)).toBeNull();
    expect(validarHoraDesarrollo({ ...datos, proyecto: ' ' })).toMatch(/proyecto/);
    expect(validarHoraDesarrollo({ ...datos, horaFin: '08:00' })).toMatch(/finalización/);
    expect(validarHoraDesarrollo({ ...datos, minutos: 60 })).toMatch(/minutos/);
    expect(validarHoraDesarrollo({ ...datos, fecha: '2026-99-99' })).toMatch(/fecha/);
  });
});
