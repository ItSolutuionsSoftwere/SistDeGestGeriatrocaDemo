import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { environment } from '../environments/environment';

export const app = initializeApp(environment.firebase);

export const auth = getAuth(app);
// La base se creó con ID `default` (no el `(default)` que asume el SDK por defecto).
export const db = getFirestore(app, 'default');
export const storage = getStorage(app);
export const functions = getFunctions(app);

/** Evita llamadas de red con una configuración ficticia. */
export const firebaseConfigured =
  Object.values(environment.firebase).every((valor) => valor.trim() !== '' && !valor.startsWith('REEMPLAZAR'));

if (environment.useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectStorageEmulator(storage, '127.0.0.1', 9199);
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
}
