// PRODUCCIÓN: plantilla sin credenciales. No reemplazar ni desplegar sin autorización explícita.
// El configurador web de Firebase es público, pero el proyecto y las reglas deben revisarse antes de usarlo.
export const environment = {
  production: true,
  useEmulators: false,
  firebase: {
    apiKey: 'REEMPLAZAR_PROD_API_KEY',
    authDomain: 'REEMPLAZAR_PROD.firebaseapp.com',
    projectId: 'REEMPLAZAR_PROD',
    storageBucket: 'REEMPLAZAR_PROD.firebasestorage.app',
    messagingSenderId: 'REEMPLAZAR_PROD_SENDER',
    appId: 'REEMPLAZAR_PROD_APP_ID',
  },
};
