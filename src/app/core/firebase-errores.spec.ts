import { describe, expect, it } from 'vitest';
import {
  esErrorDeFirestore,
  esErrorDeStorage,
  esFuncionNoDisponible,
  normalizarErrorFirestore,
  normalizarErrorFuncion,
  normalizarErrorStorage,
} from './firebase-errores';

describe('errores de Firebase en plan Spark', () => {
  it('detecta una función no desplegada', () => {
    expect(esFuncionNoDisponible({ code: 'functions/not-found' })).toBe(true);
    expect(esFuncionNoDisponible({ code: 'functions/unimplemented' })).toBe(true);
    expect(esFuncionNoDisponible({ code: 'functions/permission-denied' })).toBe(false);
  });

  it('conserva el mensaje de negocio de una Function disponible', () => {
    const error = normalizarErrorFuncion(
      { code: 'functions/permission-denied', message: 'Solo un administrador puede gestionar usuarios.' },
      'Gestión de usuarios'
    );
    expect(error.message).toBe('Solo un administrador puede gestionar usuarios.');
  });

  it('explica que la función no está disponible en Spark', () => {
    const error = normalizarErrorFuncion({ code: 'functions/not-found' }, 'Gestión de usuarios');
    expect(error.message).toContain('no disponible');
    expect(error.message).toContain('Spark');
  });

  it('detecta errores de Storage y los informa', () => {
    expect(esErrorDeStorage({ code: 'storage/unauthorized' })).toBe(true);
    expect(esErrorDeStorage({ code: 'auth/network-request-failed' })).toBe(false);
    const error = normalizarErrorStorage({ code: 'storage/unknown' }, 'Subir logo');
    expect(error.message).toContain('Storage');
    expect(error.message).toContain('Spark');
  });

  it('usa un mensaje genérico cuando el error no trae texto', () => {
    expect(normalizarErrorFuncion({}, 'Alta de usuario').message).toBe('No se pudo completar: Alta de usuario.');
  });

  it('detecta errores de Cloud Firestore', () => {
    expect(esErrorDeFirestore({ code: 'permission-denied' })).toBe(true);
    expect(esErrorDeFirestore({ code: 'resource-exhausted' })).toBe(true);
    expect(esErrorDeFirestore({ code: 'unavailable' })).toBe(true);
    expect(esErrorDeFirestore({ code: 'auth/network-request-failed' })).toBe(false);
    expect(esErrorDeFirestore({ code: 'functions/not-found' })).toBe(false);
  });

  it('explica la denegación de permisos de Firestore', () => {
    const error = normalizarErrorFirestore({ code: 'permission-denied' }, 'Alta de residente');
    expect(error.message).toContain('permisos');
  });

  it('explica la cuota agotada de Firestore en el plan Spark', () => {
    const error = normalizarErrorFirestore({ code: 'resource-exhausted' }, 'Consulta de residentes');
    expect(error.message).toContain('Spark');
    expect(error.message).toContain('Firestore');
  });

  it('explica la falta de conexión con Firestore', () => {
    const error = normalizarErrorFirestore({ code: 'unavailable' }, 'Consulta de residentes');
    expect(error.message).toContain('Cloud Firestore');
  });

  it('usa un mensaje genérico cuando Firestore no trae código específico', () => {
    const error = normalizarErrorFirestore({ code: 'failed-precondition' }, 'Actualización de residente');
    expect(error.message).toContain('no está disponible');
  });
});

