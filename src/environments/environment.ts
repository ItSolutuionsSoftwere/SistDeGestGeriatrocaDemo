// Configuración de DESARROLLO / PRUEBAS.
// Reemplazar los valores REEMPLAZAR_* por la configuración de un proyecto Firebase
// separado de producción. No subir credenciales reales al repositorio.
export const environment = {
  production: false,
  useEmulators: false,
  firebase: {
    apiKey: 'REEMPLAZAR_API_KEY',
    authDomain: 'REEMPLAZAR.firebaseapp.com',
    projectId: 'REEMPLAZAR',
    storageBucket: 'REEMPLAZAR.firebasestorage.app',
    messagingSenderId: 'REEMPLAZAR',
    appId: 'REEMPLAZAR',
  },
};
