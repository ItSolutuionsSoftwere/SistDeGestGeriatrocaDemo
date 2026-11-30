import { describe, expect, it } from 'vitest';
import {
  DatosActividad,
  estadoPorFecha,
  enMes,
  enSemana,
  validarActividad,
} from './actividad.model';

const datos: DatosActividad = {
  titulo: 'Control de presión',
  tipo: 'Control periódico',
  fecha: '2026-12-05',
  hora: '09:30',
  descripcion: '',
  residenteId: '',
  residenteNombre: '',
  responsableUid: '',
  responsableNombre: '',
  diasAnticipacion: 3,
  estadoAlerta: 'Pendiente',
};

describe('validación de actividades', () => {
  it('acepta una actividad completa', () => {
    expect(validarActividad(datos)).toBeNull();
  });

  it('exige título, tipo, fecha, hora, estado y anticipación válidos', () => {
    expect(validarActividad({ ...datos, titulo: '' })).toContain('título');
    expect(validarActividad({ ...datos, tipo: '' as DatosActividad['tipo'] })).toContain('tipo');
    expect(validarActividad({ ...datos, fecha: '' })).toContain('fecha');
    expect(validarActividad({ ...datos, hora: '9' })).toContain('hora');
    expect(validarActividad({ ...datos, diasAnticipacion: 91 })).toContain('anticipación');
  });
});

describe('estados de alerta y vistas', () => {
  it('calcula vencida, próxima y pendiente según la fecha', () => {
    expect(estadoPorFecha('2026-11-29', 3, '2026-11-30')).toBe('Vencida');
    expect(estadoPorFecha('2026-12-01', 3, '2026-11-30')).toBe('Próxima a vencer');
    expect(estadoPorFecha('2026-12-20', 3, '2026-11-30')).toBe('Pendiente');
  });

  it('ubica fechas en la semana y en el mes correctos', () => {
    expect(enSemana('2026-11-30', '2026-12-02')).toBe(true);
    expect(enSemana('2026-12-07', '2026-12-02')).toBe(false);
    expect(enMes('2026-12-31', '2026-12-02')).toBe(true);
    expect(enMes('2027-01-01', '2026-12-02')).toBe(false);
  });
});
