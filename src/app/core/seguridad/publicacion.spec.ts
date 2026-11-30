import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function leer(nombre: string): string {
  return readFileSync(resolve(process.cwd(), nombre), 'utf8');
}

function json<T>(nombre: string): T {
  return JSON.parse(leer(nombre)) as T;
}

describe('preparación para publicación controlada', () => {
  it('separa entornos mediante file replacements', () => {
    const angular = json<Record<string, any>>('angular.json');
    const build = angular['projects']['gestion-geriatrica']['architect']['build'];

    for (const [config, archivo] of [
      ['production', 'src/environments/environment.production.ts'],
      ['development', 'src/environments/environment.development.ts'],
      ['testing', 'src/environments/environment.emuladores.ts'],
      ['local', 'src/environments/environment.local.ts'],
    ] as const) {
      const reemplazos = build['configurations'][config]['fileReplacements'] as Array<{
        replace: string;
        with: string;
      }>;
      expect(reemplazos).toContainEqual({
        replace: 'src/environments/environment.ts',
        with: archivo,
      });
    }
  });

  it('define scripts de verificación previa al despliegue', () => {
    const pkg = json<{ scripts: Record<string, string> }>('package.json');

    expect(pkg.scripts['check:release']).toContain('npm run build');
    expect(pkg.scripts['check:release']).toContain('npm test');
    expect(pkg.scripts['check:release']).toContain('npm audit');
    expect(pkg.scripts['build:prod']).toContain('production');
    expect(pkg.scripts['serve:test']).toContain('testing');
  });

  it('configura reglas, índices, functions, emuladores y headers de hosting', () => {
    const firebase = json<Record<string, any>>('firebase.json');

    expect(firebase['firestore']['rules']).toBe('firestore.rules');
    expect(firebase['firestore']['indexes']).toBe('firestore.indexes.json');
    expect(firebase['functions']['source']).toBe('functions');
    expect(firebase['hosting']['rewrites']).toEqual([
      { source: '**', destination: '/index.html' },
    ]);

    const headers = firebase['hosting']['headers'][0]['headers'] as Array<{ key: string }>;
    const claves = headers.map((h) => h.key);
    expect(claves).toContain('X-Content-Type-Options');
    expect(claves).toContain('X-Frame-Options');
    expect(claves).toContain('Referrer-Policy');
    expect(claves).toContain('Permissions-Policy');
    expect(claves).toContain('Cross-Origin-Opener-Policy');

    expect(firebase['emulators']['auth']['port']).toBe(9099);
    expect(firebase['emulators']['firestore']['port']).toBe(8080);
    expect(firebase['emulators']['storage']['port']).toBe(9199);
    expect(firebase['emulators']['functions']['port']).toBe(5001);
  });

  it('endurece Hosting con CSP y HSTS', () => {
    const firebase = json<Record<string, any>>('firebase.json');
    const headers = firebase['hosting']['headers'][0]['headers'] as Array<{ key: string; value: string }>;
    const claves = headers.map((h) => h.key);
    expect(claves).toContain('Content-Security-Policy');
    expect(claves).toContain('Strict-Transport-Security');
    const csp = headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
    expect(csp).toContain("default-src 'self'");
    // El logo puede configurarse por URL pública (plan Spark sin Storage).
    expect(csp).toContain("img-src 'self' data: blob: https:");
    expect(csp).toContain("connect-src 'self' https:");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('no bloquea el inicio de sesión si la auditoría no está disponible', () => {
    const auth = leer('src/app/core/auth/auth.service.ts');
    expect(auth).toContain("void this.registrarAuditoriaSesion('inicio_sesion')");
    const bloque = auth.slice(
      auth.indexOf('registrarAuditoriaSesion(accion'),
      auth.indexOf('recuperarAcceso')
    );
    expect(bloque).toContain('try {');
    expect(bloque).toContain('catch {');
  });

  it('despliega en Spark solo Hosting, reglas e índices', () => {
    const script = leer('tools/deploy-spark.js');
    expect(script).toContain('firestore:rules,firestore:indexes,hosting');
    expect(script).not.toContain('storage,functions');
    const pkg = json<{ scripts: Record<string, string> }>('package.json');
    expect(pkg.scripts['deploy:spark']).toContain('deploy-spark');
  });

  it('ignora archivos con credenciales o configuración local', () => {
    const gitignore = leer('.gitignore');

    expect(gitignore).toContain('src/environments/environment.local.ts');
    expect(gitignore).toContain('.firebaserc');
    expect(gitignore).toContain('serviceAccount*.json');
  });

  it('incluye la identidad configurable antes del login sin imagen obligatoria', () => {
    const branding = json<{ nombre: string; logoUrl: string }>('public/branding.json');
    expect(branding.nombre.length).toBeGreaterThan(0);
    expect(typeof branding.logoUrl).toBe('string');
    expect(branding.logoUrl).toBe('');
    expect(existsSync(resolve(process.cwd(), 'public/branding/logo.svg'))).toBe(true);
    expect(existsSync(resolve(process.cwd(), 'public/branding/logo-hd.jpg'))).toBe(true);
  });

  it('incluye la documentación de entrega y operación', () => {
    const documentos = [
      'docs/AUDITORIA_SEGURIDAD.md',
      'docs/CHECKLIST_PUBLICACION.md',
      'docs/DOCUMENTACION_TECNICA.md',
      'docs/MANUAL_USUARIO.md',
      'docs/ALTA_NUEVA_RESIDENCIA.md',
      'docs/RESPALDOS_Y_RESTAURACION.md',
    ];

    for (const documento of documentos) {
      expect(existsSync(resolve(process.cwd(), documento))).toBe(true);
    }
  });
});
