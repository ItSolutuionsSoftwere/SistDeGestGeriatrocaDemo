import { describe, expect, it } from 'vitest';
import { DatosDocumento, estadoVencimiento, validarDocumento } from './documento.model';

const datos: DatosDocumento = {
  titulo: 'Contrato de ingreso',
  tipoDocumento: 'Contrato',
  clasificacion: 'Legal',
  sujetoTipo: 'residente',
  sujetoId: 'residente-1',
  sujetoNombre: 'Pérez, Juan',
  responsableUid: '',
  responsableNombre: '',
  fechaDocumento: '2026-01-01',
  fechaVencimiento: '',
  diasAnticipacion: 15,
  estado: 'Vigente',
  nivelAcceso: 'Interno',
  adjuntos: [],
  requiereAceptacion: false,
};

describe('documentación administrativa', () => {
  it('acepta un documento válido', () => {
    expect(validarDocumento(datos)).toBeNull();
  });

  it('exige título, tipo, clasificación, estado, nivel, anticipación y sujeto cuando corresponde', () => {
    expect(validarDocumento({ ...datos, titulo: '' })).toContain('título');
    expect(validarDocumento({ ...datos, tipoDocumento: '' as DatosDocumento['tipoDocumento'] })).toContain('Tipo');
    expect(validarDocumento({ ...datos, nivelAcceso: '' as DatosDocumento['nivelAcceso'] })).toContain('acceso');
    expect(validarDocumento({ ...datos, diasAnticipacion: 91 })).toContain('anticipación');
    expect(validarDocumento({ ...datos, sujetoTipo: 'residente', sujetoId: '' })).toContain('residente');
  });

  it('calcula vencidos y próximos a vencer', () => {
    expect(estadoVencimiento({ fechaVencimiento: '2026-11-29', diasAnticipacion: 5, estado: 'Vigente' }, '2026-11-30')).toBe('Vencido');
    expect(estadoVencimiento({ fechaVencimiento: '2026-12-02', diasAnticipacion: 5, estado: 'Vigente' }, '2026-11-30')).toBe('Próximo a vencer');
    expect(estadoVencimiento({ fechaVencimiento: '2027-01-01', diasAnticipacion: 5, estado: 'Vigente' }, '2026-11-30')).toBe('Vigente');
    expect(estadoVencimiento({ fechaVencimiento: '', diasAnticipacion: 5, estado: 'Vigente' }, '2026-11-30')).toBe('Sin vencimiento');
  });
});
