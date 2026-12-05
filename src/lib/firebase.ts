import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function warmUpPopupAuth(): void {
  if (typeof window === 'undefined') return;
  try {
    const internalAuth = auth as unknown as {
      _popupRedirectResolver?: {
        _initialize?: (authInstance: typeof auth) => Promise<unknown>;
        _originValidation?: (authInstance: typeof auth) => Promise<unknown>;
      };
    };
    const resolver = internalAuth._popupRedirectResolver;
    if (resolver && typeof resolver._initialize === 'function') {
      void resolver._initialize(auth).catch(() => {});
    }
    if (resolver && typeof resolver._originValidation === 'function') {
      void resolver._originValidation(auth).catch(() => {});
    }
  } catch {
    // Non-fatal if internal resolver shape varies across SDK versions
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function maskEmail(email: string | null | undefined): string {
  if (!email) return '';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return 'your email';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export function formatSafeUserError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (!raw) return fallback;

  if (raw.includes('Quota exceeded')) {
    return 'Daily cloud sync quota reached for today. Your local progress stays safe on this device.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Cloud sync requires a verified signed-in account. Your local progress remains saved.';
  }
  if (raw.includes('the client is offline') || raw.includes('unavailable')) {
    return 'Unable to reach cloud sync right now. Your local progress remains saved.';
  }
  // Never expose raw JSON diagnostic payloads, paths, UIDs, or email addresses in the UI
  if (raw.trim().startsWith('{') || raw.includes('authInfo') || raw.includes('@')) {
    return fallback;
  }
  return fallback;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ? maskEmail(auth.currentUser.email) : null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email ? maskEmail(provider.email) : null,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
