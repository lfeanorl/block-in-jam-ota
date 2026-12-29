import { Capacitor } from '@capacitor/core';
import {
  GoogleAuthProvider,
  OAuthProvider,
  deleteUser,
  linkWithCredential,
  linkWithPopup,
  signInWithCredential,
  type AuthCredential,
  type User,
} from 'firebase/auth';
import { ensureAnonymousAuth, getFirebaseAuth } from './firebaseService';
import {
  applyChosenSaveBundle,
  fetchCloudSaveBundle,
  readLocalSaveSnapshot,
  wipeAllSavedData,
  type PlayerSaveBundle,
} from './persistenceService';

export type LinkProviderId = 'google' | 'apple';

export interface AccountLinkStatus {
  isSignedIn: boolean;
  isAnonymous: boolean;
  uid: string | null;
  email: string | null;
  providers: LinkProviderId[];
}

export type LinkAccountResult =
  | { status: 'linked'; provider: LinkProviderId; email: string | null; uid: string }
  | {
      status: 'conflict';
      provider: LinkProviderId;
      email: string | null;
      uid: string;
      localBundle: PlayerSaveBundle;
      cloudBundle: PlayerSaveBundle;
    }
  | { status: 'cancelled' }
  | { status: 'error'; code: 'unconfigured' | 'plugin_missing' | 'network' | 'generic' };

export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; error: 'requires_recent_login' | 'generic' };

interface NativeAuthSignInResult {
  credential?: {
    idToken?: string | null;
    accessToken?: string | null;
    nonce?: string | null;
  };
}

interface NativeFirebaseAuthPlugin {
  signInWithGoogle?: () => Promise<NativeAuthSignInResult>;
  signInWithApple?: () => Promise<NativeAuthSignInResult>;
}

function getNativeAuthPlugin(): NativeFirebaseAuthPlugin | null {
  const plugins = (Capacitor as unknown as { Plugins?: Record<string, unknown> }).Plugins;
  const raw = plugins?.FirebaseAuthentication;
  if (!raw || typeof raw !== 'object') return null;
  return raw as NativeFirebaseAuthPlugin;
}

export function getPlatformKind(): 'android' | 'ios' | 'web' {
  const p = Capacitor.getPlatform();
  if (p === 'android') return 'android';
  if (p === 'ios') return 'ios';
  return 'web';
}

export function getAccountLinkStatus(): AccountLinkStatus {
  const user = getFirebaseAuth()?.currentUser ?? null;
  if (!user) {
    return { isSignedIn: false, isAnonymous: true, uid: null, email: null, providers: [] };
  }
  const providers: LinkProviderId[] = [];
  for (const info of user.providerData) {
    if (info.providerId === 'google.com' && !providers.includes('google')) providers.push('google');
    if (info.providerId === 'apple.com' && !providers.includes('apple')) providers.push('apple');
  }
  return {
    isSignedIn: true,
    isAnonymous: user.isAnonymous,
    uid: user.uid,
    email: user.email ?? null,
    providers,
  };
}

function buildWebProvider(provider: LinkProviderId): GoogleAuthProvider | OAuthProvider {
  if (provider === 'google') {
    return new GoogleAuthProvider();
  }
  const apple = new OAuthProvider('apple.com');
  apple.addScope('email');
  apple.addScope('name');
  return apple;
}

function buildCredentialFromNative(
  provider: LinkProviderId,
  result: NativeAuthSignInResult
): AuthCredential | null {
  const idToken = result?.credential?.idToken ?? undefined;
  const accessToken = result?.credential?.accessToken ?? undefined;
  const rawNonce = result?.credential?.nonce ?? undefined;
  if (provider === 'google') {
    if (!idToken && !accessToken) return null;
    return GoogleAuthProvider.credential(idToken ?? null, accessToken ?? undefined);
  }
  if (!idToken) return null;
  return new OAuthProvider('apple.com').credential({
    idToken,
    rawNonce,
  });
}

async function resolveExistingAccountConflict(
  provider: LinkProviderId,
  credential: AuthCredential,
  localBundle: PlayerSaveBundle
): Promise<LinkAccountResult> {
  const auth = getFirebaseAuth();
  if (!auth) return { status: 'error', code: 'unconfigured' };
  const signedCred = await signInWithCredential(auth, credential);
  const targetUser = signedCred.user;
  const cloudBundle = await fetchCloudSaveBundle(targetUser.uid);

  if (cloudBundle && Object.keys(cloudBundle.entries).length > 0) {
    return {
      status: 'conflict',
      provider,
      email: targetUser.email ?? null,
      uid: targetUser.uid,
      localBundle,
      cloudBundle,
    };
  }

  await applyChosenSaveBundle('local', localBundle);
  return {
    status: 'linked',
    provider,
    email: targetUser.email ?? null,
    uid: targetUser.uid,
  };
}

function extractAuthCode(err: unknown): string {
  if (!err || typeof err !== 'object') return '';
  return 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
}

function extractCredentialFromError(provider: LinkProviderId, err: unknown): AuthCredential | null {
  if (!err || typeof err !== 'object') return null;
  try {
    return provider === 'google'
      ? GoogleAuthProvider.credentialFromError(err as { customData?: Record<string, unknown> } as never)
      : OAuthProvider.credentialFromError(err as { customData?: Record<string, unknown> } as never);
  } catch {
    return null;
  }
}

export async function linkPermanentAccount(provider: LinkProviderId): Promise<LinkAccountResult> {
  const auth = getFirebaseAuth();
  if (!auth) return { status: 'error', code: 'unconfigured' };
  const user: User | null = auth.currentUser ?? (await ensureAnonymousAuth());
  if (!user) return { status: 'error', code: 'network' };

  const localBundle = readLocalSaveSnapshot();
  const platform = getPlatformKind();

  try {
    if (platform !== 'web') {
      const plugin = getNativeAuthPlugin();
      const fn = provider === 'google' ? plugin?.signInWithGoogle : plugin?.signInWithApple;
      if (typeof fn !== 'function') {
        return { status: 'error', code: 'plugin_missing' };
      }
      const nativeRes = await fn.call(plugin);
      const cred = buildCredentialFromNative(provider, nativeRes);
      if (!cred) return { status: 'cancelled' };

      try {
        const linked = await linkWithCredential(user, cred);
        await applyChosenSaveBundle('local', localBundle);
        return {
          status: 'linked',
          provider,
          email: linked.user.email ?? null,
          uid: linked.user.uid,
        };
      } catch (err) {
        const code = extractAuthCode(err);
        if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
          return await resolveExistingAccountConflict(provider, cred, localBundle);
        }
        throw err;
      }
    }

    const webProvider = buildWebProvider(provider);
    try {
      const linked = await linkWithPopup(user, webProvider);
      await applyChosenSaveBundle('local', localBundle);
      return {
        status: 'linked',
        provider,
        email: linked.user.email ?? null,
        uid: linked.user.uid,
      };
    } catch (err) {
      const code = extractAuthCode(err);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { status: 'cancelled' };
      }
      if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
        const cred = extractCredentialFromError(provider, err);
        if (cred) {
          return await resolveExistingAccountConflict(provider, cred, localBundle);
        }
      }
      throw err;
    }
  } catch (err) {
    const code = extractAuthCode(err);
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { status: 'cancelled' };
    }
    if (code === 'auth/network-request-failed') {
      return { status: 'error', code: 'network' };
    }
    return { status: 'error', code: 'generic' };
  }
}

export async function deleteCurrentAccount(): Promise<DeleteAccountResult> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser ?? null;
  try {
    await wipeAllSavedData();
    if (user) {
      await deleteUser(user);
    }
    return { ok: true };
  } catch (err) {
    const code = extractAuthCode(err);
    if (code === 'auth/requires-recent-login') {
      return { ok: false, error: 'requires_recent_login' };
    }
    return { ok: false, error: 'generic' };
  }
}
