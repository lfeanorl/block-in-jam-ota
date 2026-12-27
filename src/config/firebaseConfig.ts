export const FOUNDER_ADMIN_EMAIL = 'yunuscelix6@gmail.com';

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

/**
 * Populated automatically from Firebase CLI (`apps:sdkconfig WEB`).
 * Do not commit private admin credentials here — Firebase client config is public by design.
 */
export const firebaseConfig: FirebaseClientConfig = {
  apiKey: 'AIzaSyC-L_0SuZSLN6vJVb-cDCqf6sqZQChVK48',
  authDomain: 'block-in-jam-938d7.firebaseapp.com',
  projectId: 'block-in-jam-938d7',
  storageBucket: 'block-in-jam-938d7.firebasestorage.app',
  messagingSenderId: '152062699348',
  appId: '1:152062699348:web:a6d46be95501fbe3d8cac1',
  measurementId: 'G-HCHZ2GV5GH',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}
