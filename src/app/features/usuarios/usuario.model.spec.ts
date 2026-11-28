import { describe, expect, it } from 'vitest';
import { emailValido, passwordValida } from './usuario.model';

describe('validación de usuarios', () => {
  it('acepta emails válidos y rechaza inválidos', () => {
    expect(emailValido('usuario@residencia.com')).toBe(true);
    expect(emailValido('usuario')).toBe(false);
    expect(emailValido('usuario@')).toBe(false);
  });

  it('exige contraseñas de al menos 8 caracteres', () => {
    expect(passwordValida('1234567')).toBe(false);
    expect(passwordValida('12345678')).toBe(true);
  });
});
