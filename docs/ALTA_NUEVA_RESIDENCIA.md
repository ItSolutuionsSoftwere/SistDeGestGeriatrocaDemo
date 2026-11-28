# Procedimiento: registrar una nueva residencia sin mezclar datos

Aplica tanto para la residencia piloto como para cualquier alta futura. **No ejecutar en producción sin autorización explícita.** En pruebas usar solo datos ficticios.

## Principio de separación

- Un `residenciaId` es un identificador único e inmutable. Nunca se reutiliza, nunca se renombra.
- El `residenciaId` del documento, del claim y de **cada** subcolección debe coincidir exactamente.
- El usuario nunca escribe el `residenciaId` en un formulario: se toma del token.
- No se copian documentos de una residencia a otra. Si se necesita una estructura similar, se crea vacía y se carga con datos nuevos.

## Paso 1 — Elegir el identificador

Ejemplo: `residencia-piloto-01`.

- Usar solo minúsculas, números y guiones.
- Evitar nombres comerciales, emails, DNI o datos identificatorios.
- Registrar el valor en el inventario de residencias del operador (fuera del repositorio).

## Paso 2 — Crear el documento raíz (entorno de desarrollo/pruebas)

En Firebase Console o Admin SDK, crear:

```text
residencias/residencia-piloto-01
{
  residenciaId: "residencia-piloto-01",
  nombre: "Residencia ficticia de pruebas",
  direccion: "",
  telefono: "",
  emailContacto: "",
  activo: true,
  createdAt: <timestamp del servidor>,
  updatedAt: <timestamp del servidor>
}
```

Verificar que el campo `residenciaId` exista: las reglas reforzadas lo exigen aunque el ID del documento ya lo contenga.

## Paso 3 — Crear el primer administrador

Opción recomendada en desarrollo: el administrador existente usa la pantalla **Usuarios** → *Nuevo usuario*. La Cloud Function toma `residenciaId` del claim de quien llama.

Si no hay ningún administrador aún, usar Admin SDK **solo en el proyecto de desarrollo/pruebas**:

```js
const uid = '<uid-dev>';
await admin.auth().setCustomUserClaims(uid, {
  residenciaId: 'residencia-piloto-01',
  rol: 'Administrador',
  activo: true,
  permisos: [], // opcional; se infiere del rol
});
await admin.firestore().doc(`usuarios/${uid}`).set({
  nombre: 'Admin de pruebas',
  email: 'admin@prueba.test',
  residenciaId: 'residencia-piloto-01',
  rol: 'Administrador',
  activo: true,
  createdAt: admin.firestore.FieldValue.serverTimestamp(),
});
```

Después, el usuario debe cerrar sesión e ingresar de nuevo para refrescar el token.

## Paso 4 — Crear el resto de usuarios

- Desde **Usuarios**, completar correo, nombre, rol y estado.
- No existe campo editable de `residenciaId`: se hereda del administrador que crea al usuario.
- Roles sugeridos para la piloto: 1 Administrador, 1 Profesional, 1 Cuidador, 1 Administrativo.
- Verificar en cada ficha que `residenciaId` coincide con la residencia nueva.

## Paso 5 — Cargar datos mínimos de prueba

Orden recomendado, todo con datos ficticios:

1. Configuración institucional de la residencia.
2. Un residente de prueba y un contacto responsable.
3. Una habitación y una cama; asignar el residente.
4. Un turno de personal y una licencia de prueba.
5. Un registro de cuidado.
6. Una indicación firmada por el profesional y una administración **confirmada** por el cuidador.
7. Un cargo y un pago vinculado.
8. Revisar dashboard e informes.

## Paso 6 — Verificar aislamiento (obligatorio antes de producción)

Crear una segunda residencia ficticia (`residencia-prueba-b`) con su propio administrador. Con el usuario de la residencia A intentar:

- Leer `usuarios/{uid}` de B.
- Editar o borrar residentes, camas, turnos o cargos de B.
- Administrar una indicación de B.
- Descargar un archivo de `residencias/residencia-prueba-b/...`.

Todas las operaciones deben fallar por reglas, no solo por ocultar botones en la UI. Repetir con cada rol.

## Paso 7 — Cerrar el alta

- [ ] `residencias/{id}.residenciaId` coincide con el ID del documento
- [ ] Todos los documentos creados tienen el mismo `residenciaId`
- [ ] Claims del administrador: `activo: true`, rol válido, `residenciaId` correcto
- [ ] Usuarios creados con roles esperados y token refrescado
- [ ] Prueba A vs B superada
- [ ] Backup ejecutado según `docs/RESPALDOS_Y_RESTAURACION.md`
- [ ] Sin datos reales ni clínicos en el entorno de prueba

## Prohibiciones

- No importar un dump de otra residencia “para tener algo cargado”.
- No cambiar el `residenciaId` de un documento existente para migrarlo.
- No usar el proyecto de producción para probar el alta.
- No desplegar reglas o functions sin autorización.
