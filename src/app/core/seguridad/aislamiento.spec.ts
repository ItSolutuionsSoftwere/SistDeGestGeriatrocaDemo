import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  addDoc: vi.fn(),
  collection: vi.fn(() => 'coleccion'),
  doc: vi.fn((...segmentos: string[]) => segmentos.join('/')),
  query: vi.fn((...args: unknown[]) => args),
  where: vi.fn((...args: unknown[]) => args),
  writeBatch: vi.fn(() => ({ update: vi.fn(), set: vi.fn(), commit: vi.fn(async () => undefined) })),
}));

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return { ...actual, ...mocks };
});
import { AuthService } from '../auth/auth.service';
import { AdministracionService } from '../../features/administracion/administracion.service';
import { HabitacionesService } from '../../features/habitaciones/habitaciones.service';
import { MedicamentosService } from '../../features/medicamentos/medicamentos.service';
import { PersonalService } from '../../features/personal/personal.service';
import { ResidentesService } from '../../features/residentes/residentes.service';

function snapshot(residenciaId?: string) {
  return {
    id: 'documento',
    exists: () => residenciaId !== undefined,
    data: () => (residenciaId === undefined ? undefined : { residenciaId }),
  };
}

function instalar() {
  TestBed.configureTestingModule({
    providers: [{
      provide: AuthService,
      useValue: {
        residenciaId: () => 'residencia-a',
        usuario: () => ({ uid: 'uid-a', nombre: 'Usuario A' }),
        tienePermiso: () => true,
      },
    }],
  });
}

describe('defensa en profundidad: operaciones sobre otra residencia', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    instalar();
  });

  it('impide editar un residente de la residencia B', async () => {
    mocks.getDoc.mockResolvedValue(snapshot('residencia-b'));
    const service = TestBed.runInInjectionContext(() => new ResidentesService());

    await expect(service.actualizar('residente-b', { nombre: 'Modificado' })).rejects.toThrow(/residencia/);
    expect(mocks.updateDoc).not.toHaveBeenCalled();
  });

  it('impide borrar un contacto de la residencia B', async () => {
    mocks.getDoc.mockResolvedValue(snapshot('residencia-b'));
    const service = TestBed.runInInjectionContext(() => new ResidentesService());

    await expect(service.eliminarContacto('contacto-b')).rejects.toThrow(/residencia/);
    expect(mocks.deleteDoc).not.toHaveBeenCalled();
  });

  it('impide editar una habitación de la residencia B', async () => {
    mocks.getDoc.mockResolvedValue(snapshot('residencia-b'));
    const service = TestBed.runInInjectionContext(() => new HabitacionesService());

    await expect(service.actualizar('habitacion-b', { numero: '99' })).rejects.toThrow(/residencia/);
    expect(mocks.updateDoc).not.toHaveBeenCalled();
  });

  it('impide asignar un residente de la residencia B a una cama de la A', async () => {
    mocks.getDoc
      .mockResolvedValueOnce(snapshot('residencia-a'))
      .mockResolvedValueOnce(snapshot('residencia-b'));
    const service = TestBed.runInInjectionContext(() => new HabitacionesService());

    await expect(service.asignarResidente('cama-a', 'residente-b')).rejects.toThrow(/residencia/);
    expect(mocks.writeBatch).not.toHaveBeenCalled();
  });

  it('impide borrar turnos de personal de otra residencia', async () => {
    mocks.getDoc.mockResolvedValue(snapshot('residencia-b'));
    const service = TestBed.runInInjectionContext(() => new PersonalService());

    await expect(service.eliminarTurno('personal-b', 'turno-b')).rejects.toThrow(/residencia/);
    expect(mocks.deleteDoc).not.toHaveBeenCalled();
  });

  it('impide desactivar una indicación de la residencia B', async () => {
    mocks.getDoc.mockResolvedValue(snapshot('residencia-b'));
    const service = TestBed.runInInjectionContext(() => new MedicamentosService());

    await expect(service.desactivarIndicacion('indicacion-b')).rejects.toThrow(/residencia/);
    expect(mocks.updateDoc).not.toHaveBeenCalled();
  });

  it('impide anular un cargo de la residencia B', async () => {
    mocks.getDoc.mockResolvedValue(snapshot('residencia-b'));
    const service = TestBed.runInInjectionContext(() => new AdministracionService());

    await expect(service.anularCargo('cargo-b')).rejects.toThrow(/residencia/);
    expect(mocks.updateDoc).not.toHaveBeenCalled();
  });
});
