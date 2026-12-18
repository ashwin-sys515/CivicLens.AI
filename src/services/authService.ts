import {
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as updateFirebaseProfile,
  User as FirebaseUser,
  TotpMultiFactorGenerator,
  multiFactor,
  getMultiFactorResolver,
  MultiFactorResolver,
  TotpSecret,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { User, UserRole } from '../types';
import { USERS_COLLECTION } from './dataService';

export interface AuthSession {
  user: User;
  firebaseUser: FirebaseUser;
}

export class AuthFlowError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'AuthFlowError';
    this.code = code;
  }
}

export class MultiFactorRequiredError extends AuthFlowError {
  resolver: MultiFactorResolver;

  constructor(resolver: MultiFactorResolver) {
    super('multi-factor-required', 'Two-Factor Authentication (TOTP) code required.');
    this.name = 'MultiFactorRequiredError';
    this.resolver = resolver;
  }
}

function roleFromClaims(claims: Record<string, unknown>): UserRole {
  return claims.role === 'authority' || claims.admin === true ? 'authority' : 'citizen';
}

function toAppUser(firebaseUser: FirebaseUser, profile: Record<string, unknown>, role: UserRole): User {
  const createdAt = typeof profile.createdAt === 'string'
    ? profile.createdAt
    : firebaseUser.metadata.creationTime || new Date().toISOString();
  const photo = typeof profile.photo === 'string' ? profile.photo : firebaseUser.photoURL || undefined;

  return {
    id: firebaseUser.uid,
    name: typeof profile.name === 'string' ? profile.name : firebaseUser.displayName || 'CivicLens member',
    email: firebaseUser.email || '',
    phone: typeof profile.phone === 'string' ? profile.phone : firebaseUser.phoneNumber || '',
    role,
    ...(photo ? { photo } : {}),
    createdAt,
    impactScore: typeof profile.impactScore === 'number' ? profile.impactScore : 0,
    badge: typeof profile.badge === 'string' ? profile.badge : (role === 'authority' ? 'Public Works Officer' : 'Civic Contributor'),
    ward: typeof profile.ward === 'string' ? profile.ward : '',
  };
}

export const AuthService = {
  /**
   * Keep the login session in this browser tab and derive permissions only from
   * a verified Firebase ID token. Firestore profile data never grants a role.
   */
  subscribeToAuth(callback: (session: AuthSession | null, loading: boolean) => void): () => void {
    let disposed = false;
    let unsubscribe = () => {};
    callback(null, true);

    void setPersistence(auth, browserSessionPersistence)
      .then(() => {
        if (disposed) return;
        unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
          if (disposed) return;
          if (!firebaseUser || !firebaseUser.emailVerified) {
            callback(null, false);
            return;
          }

          try {
            const token = await firebaseUser.getIdTokenResult();
            if (disposed || auth.currentUser?.uid !== firebaseUser.uid) return;

            const role = roleFromClaims(token.claims);
            let profile: Record<string, unknown> = {};

            try {
              const snapshot = await getDoc(doc(db, USERS_COLLECTION, firebaseUser.uid));
              if (snapshot.exists()) profile = snapshot.data();
              else {
                const newProfile = toAppUser(firebaseUser, {}, role);
                await setDoc(doc(db, USERS_COLLECTION, firebaseUser.uid), newProfile);
                profile = newProfile as unknown as Record<string, unknown>;
              }
            } catch {
              // Firestore can be temporarily unavailable; Firebase Auth remains authoritative.
            }

            if (disposed || auth.currentUser?.uid !== firebaseUser.uid) return;
            callback({
              user: toAppUser(firebaseUser, profile, role),
              firebaseUser,
            }, false);
          } catch {
            if (disposed) return;
            callback(null, false);
          }
        });
      })
      .catch(() => {
        if (!disposed) callback(null, false);
      });

    return () => {
      disposed = true;
      unsubscribe();
    };
  },

  async signIn(email: string, password: string): Promise<FirebaseUser> {
    await setPersistence(auth, browserSessionPersistence);
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!credential.user.emailVerified) {
        try {
          await sendEmailVerification(credential.user);
        } catch {
          // The user receives the same generic response either way.
        }
        await firebaseSignOut(auth);
        throw new AuthFlowError(
          'email-verification-required',
          'If this account needs email verification, a verification link has been sent.'
        );
      }
      return credential.user;
    } catch (error: any) {
      if (error?.code === 'auth/multi-factor-auth-required') {
        const resolver = getMultiFactorResolver(auth, error);
        throw new MultiFactorRequiredError(resolver);
      }
      if (error instanceof AuthFlowError) throw error;
      throw error;
    }
  },

  async resolveMfaSignIn(resolver: MultiFactorResolver, verificationCode: string): Promise<FirebaseUser> {
    const totpHint = resolver.hints.find((hint) => hint.factorId === TotpMultiFactorGenerator.FACTOR_ID) || resolver.hints[0];
    if (!totpHint) throw new AuthFlowError('mfa-failed', 'No supported TOTP authenticator factor found for this account.');

    const assertion = TotpMultiFactorGenerator.assertionForSignIn(totpHint.uid, verificationCode.trim());
    const userCredential = await resolver.resolveSignIn(assertion);

    if (!userCredential.user.emailVerified) {
      await firebaseSignOut(auth);
      throw new AuthFlowError('email-verification-required', 'Email verification is required.');
    }
    return userCredential.user;
  },

  async startTotpEnrollment(user: FirebaseUser): Promise<{ secret: TotpSecret; qrCodeUrl: string; secretKey: string }> {
    const mfaUser = multiFactor(user);
    const session = await mfaUser.getSession();
    const secret = await TotpMultiFactorGenerator.generateSecret(session);
    const qrCodeUrl = secret.generateQrCodeUrl(user.email || 'user', 'CivicLens RoadRadar');
    return { secret, qrCodeUrl, secretKey: secret.secretKey };
  },

  async finishTotpEnrollment(user: FirebaseUser, secret: TotpSecret, verificationCode: string): Promise<void> {
    const mfaUser = multiFactor(user);
    const assertion = TotpMultiFactorGenerator.assertionForEnrollment(secret, verificationCode.trim());
    await mfaUser.enroll(assertion, 'Authenticator App');
  },

  isMfaEnrolled(user: FirebaseUser): boolean {
    const mfaUser = multiFactor(user);
    return mfaUser.enrolledFactors.length > 0;
  },

  async register(email: string, password: string, name: string): Promise<void> {
    if (password.length < 11) {
      throw new AuthFlowError('weak-password', 'Choose a strong password of at least 11 characters.');
    }
    if (!name.trim() || !email.trim()) {
      throw new AuthFlowError('invalid-registration', 'Enter your name and email address.');
    }
    await setPersistence(auth, browserSessionPersistence);
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    try {
      await updateFirebaseProfile(credential.user, { displayName: name.trim() });
      await sendEmailVerification(credential.user);
    } finally {
      await firebaseSignOut(auth);
    }
  },

  async requestPasswordReset(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // Do not reveal whether an account with this email exists.
    }
  },

  async signOut(): Promise<void> {
    await firebaseSignOut(auth);
  },

  async updateProfile(userId: string, data: Partial<User>): Promise<void> {
    if (auth.currentUser?.uid !== userId) throw new AuthFlowError('not-authorized', 'You can only edit your own profile.');
    const safeUpdates: Partial<Pick<User, 'name' | 'phone' | 'photo' | 'ward'>> = {};
    if (typeof data.name === 'string') safeUpdates.name = data.name.trim().slice(0, 100);
    if (typeof data.phone === 'string') safeUpdates.phone = data.phone.trim().slice(0, 40);
    if (typeof data.photo === 'string') safeUpdates.photo = data.photo.slice(0, 2048);
    if (typeof data.ward === 'string') safeUpdates.ward = data.ward.trim().slice(0, 100);
    await updateDoc(doc(db, USERS_COLLECTION, userId), safeUpdates);
  },

  getCurrentFirebaseUser(): FirebaseUser | null {
    return auth.currentUser;
  },
};
