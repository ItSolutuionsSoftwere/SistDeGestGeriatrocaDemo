// PRUEBAS: conecta a los emuladores locales definidos en firebase.json (9099/8080/9199/5001).
// Proyecto "demo-": Firebase CLI nunca lo trata como un proyecto real. Todos los datos son ficticios.
export const environment = {
  production: false,
  useEmulators: true,
  firebase: {
    apiKey: 'demo-api-key',
    authDomain: 'demo-geriatrico.firebaseapp.com',
    projectId: 'demo-geriatrico',
    storageBucket: 'demo-geriatrico.firebasestorage.app',
    messagingSenderId: 'demo-sender',
    appId: 'demo-app-id',
  },
};
