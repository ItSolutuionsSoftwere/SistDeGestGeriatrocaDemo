// PRUEBAS: conecta a los emuladores locales definidos en firebase.json (9099/8080/9199/5001).
// Los valores firebase son ficticios a propósito: nunca se envían datos al proyecto real.
export const environment = {
  production: false,
  useEmulators: true,
  firebase: {
    apiKey: 'REEMPLAZAR_TEST_API_KEY',
    authDomain: 'REEMPLAZAR_TEST.firebaseapp.com',
    projectId: 'REEMPLAZAR_TEST',
    storageBucket: 'REEMPLAZAR_TEST.firebasestorage.app',
    messagingSenderId: 'REEMPLAZAR_TEST_SENDER',
    appId: 'REEMPLAZAR_TEST_APP_ID',
  },
};
