import { describe, expect, it } from 'vitest';
import {
  DatosNovedad,
  MAX_ADJUNTOS_NOVEDAD,
  validarAdjunto,
  validarNovedad,
} from './novedad.model';

const novedad: DatosNovedad = {
  titulo: 'Caída sin consecuencias',
  clasificacion: 'Seguridad',
  residenteId: 'residente-1',
  observaciones: 'Se asiste al residente y se avisa a enfermería.',
  responsableUid: '',
  responsableNombre: '',
  estado: 'Pendiente',
  adjuntos: [],
};

describe('validación de novedades', () => {
  it('acepta una novedad completa sin residente ni adjuntos', () => {
    expect(validarNovedad({ ...novedad, clasificacion: 'Asistencial', residenteId: '' })).toBeNull();
  });

  it('exige título, clasificación, observaciones y estado válidos', () => {
    expect(validarNovedad({ ...novedad, titulo: '' })).toContain('título');
    expect(validarNovedad({ ...novedad, clasificacion: '' as DatosNovedad['clasificacion'] })).toContain('clasificación');
    expect(validarNovedad({ ...novedad, observaciones: '' })).toContain('observaciones');
    expect(validarNovedad({ ...novedad, estado: '' as DatosNovedad['estado'] })).toContain('estado');
  });

  it('limita la cantidad de adjuntos', () => {
    const muchos = Array.from({ length: MAX_ADJUNTOS_NOVEDAD + 1 }, () => ({
      path: 'residencias/r/novedades/n/f.pdf', url: 'https://x', nombre: 'f.pdf',
      contentType: 'application/pdf', size: 1,
    }));
    expect(validarNovedad({ ...novedad, adjuntos: muchos })).toContain('adjuntar');
  });

  it('solo admite imágenes y PDF de hasta 10 MB', () => {
    expect(validarAdjunto(new File(['a'], 'f.pdf', { type: 'application/pdf' }))).toBeNull();
    expect(validarAdjunto(new File(['a'], 'f.png', { type: 'image/png' }))).toBeNull();
    expect(validarAdjunto(new File(['a'], 'f.exe', { type: 'application/octet-stream' }))).toContain('PDF');
    const grande = new File([new Uint8Array(11 * 1024 * 1024)], 'g.png', { type: 'image/png' });
    expect(validarAdjunto(grande)).toContain('10 MB');
  });
});
