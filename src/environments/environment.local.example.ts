// Plantilla para trabajo local. Copiar a environment.local.ts y completar con el proyecto
// de desarrollo/pruebas. environment.local.ts está ignorado por git: NUNCA subirlo.
export const environment = {
  production: false,
  useEmulators: false,
  firebase: {
    apiKey: 'REEMPLAZAR_LOCAL_API_KEY',
    authDomain: 'REEMPLAZAR_LOCAL.firebaseapp.com',
    projectId: 'REEMPLAZAR_LOCAL',
    storageBucket: 'REEMPLAZAR_LOCAL.firebasestorage.app',
    messagingSenderId: 'REEMPLAZAR_LOCAL_SENDER',
    appId: 'REEMPLAZAR_LOCAL_APP_ID',
  },
};
