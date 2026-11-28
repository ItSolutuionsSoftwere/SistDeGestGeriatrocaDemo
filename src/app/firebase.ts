import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { environment } from '../environments/environment';

const app = initializeApp(environment.firebase);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

/** Evita llamadas de red con una configuración ficticia. */
export const firebaseConfigured = !environment.firebase.apiKey.startsWith('REEMPLAZAR');
