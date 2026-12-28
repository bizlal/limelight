import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

export class ClientAuthError extends Error {
  code: 'not_authenticated' | 'not_configured';

  constructor(code: 'not_authenticated' | 'not_configured', message: string) {
    super(message);
    this.name = 'ClientAuthError';
    this.code = code;
  }
}

function firebaseConfig() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  if (
    !config.apiKey ||
    !config.authDomain ||
    !config.projectId ||
    !config.appId ||
    !/^[a-z0-9-]{4,63}$/i.test(config.projectId) ||
    !/^[a-z0-9.-]+$/i.test(config.authDomain)
  ) {
    throw new ClientAuthError(
      'not_configured',
      'Limelight sign-in is not configured.'
    );
  }
  return config;
}

let appPromise: Promise<FirebaseApp> | null = null;

async function getFirebaseApp(): Promise<FirebaseApp> {
  if (typeof window === 'undefined') {
    throw new ClientAuthError(
      'not_authenticated',
      'Sign in before continuing.'
    );
  }
  if (!appPromise) {
    appPromise = Promise.resolve().then(() => {
      const expected = firebaseConfig();
      const existing = getApps().find((app) => app.name === '[DEFAULT]');
      if (existing) {
        const actual = getApp().options;
        if (
          actual.apiKey !== expected.apiKey ||
          actual.authDomain !== expected.authDomain ||
          actual.projectId !== expected.projectId ||
          actual.appId !== expected.appId
        ) {
          throw new ClientAuthError(
            'not_configured',
            'Limelight sign-in is not configured.'
          );
        }
        return existing;
      }
      try {
        return initializeApp(expected);
      } catch (_) {
        throw new ClientAuthError(
          'not_configured',
          'Limelight sign-in is not configured.'
        );
      }
    });
  }
  return appPromise;
}

export async function getFirebaseIdToken(
  forceRefresh = false
): Promise<string> {
  const auth = getAuth(await getFirebaseApp());
  const user = auth.currentUser;
  if (!user) {
    throw new ClientAuthError(
      'not_authenticated',
      'Sign in before continuing.'
    );
  }
  return user.getIdToken(forceRefresh);
}
