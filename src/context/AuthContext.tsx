'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getIdTokenResult,
  onAuthStateChanged,
  sendPasswordResetEmail as firebaseSendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import { UserProfile, Farm, FarmerCrop, Language } from '@/types';
import { MOCK_FARM, MOCK_FARMER_CROP } from '@/lib/mock-data';
import { firebaseAuth, firebaseConfigured, firestore } from '@/lib/firebase';

type AuthResult = { success: boolean; message: string };
type ProfileUpdate = Pick<
  Partial<UserProfile>,
  | 'full_name'
  | 'fullName'
  | 'phone'
  | 'mobileNumber'
  | 'language'
  | 'preferredLanguage'
  | 'state'
  | 'district'
  | 'village'
>;

interface AuthContextType {
  user: UserProfile | null;
  farm: Farm | null;
  activeCrop: FarmerCrop | null;
  isLoggedIn: boolean;
  isAdmin: boolean;
  authReady: boolean;
  authError: string | null;
  firebaseConfigured: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string,
    mobileNumber: string
  ) => Promise<AuthResult>;
  loginWithEmail: (email: string, password: string) => Promise<AuthResult>;
  sendPasswordResetEmail: (email: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateProfile: (profile: ProfileUpdate) => Promise<void>;
  updateFarm: (farm: Partial<Farm>) => void;
  setActiveCrop: (crop: FarmerCrop) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = error.code;
    return typeof code === 'string' ? code : '';
  }
  return '';
}

function getAuthErrorMessage(error: unknown, action: 'login' | 'signup' | 'reset' | 'profile'): string {
  const code = getErrorCode(error);
  const messages: Record<string, string> = {
    'auth/email-already-in-use': 'An account with this email already exists. Please sign in instead.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/wrong-password': 'Email or password is incorrect.',
    'auth/user-not-found': 'Email or password is incorrect.',
    'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
    'auth/network-request-failed': 'Could not reach Firebase. Check your internet connection and try again.',
    'auth/operation-not-allowed': 'Email and password sign-in is not enabled for this Firebase project.',
    'auth/unauthorized-domain': 'This site is not authorized in the Firebase Authentication settings.',
    'firestore/permission-denied': 'Firebase rejected the profile operation. Check that the Firestore security rules are deployed.',
  };

  if (code === 'auth/user-not-found' && action === 'reset') {
    return 'If an account exists for this email, a password reset link will be sent.';
  }
  if (messages[code]) return messages[code];
  if (action === 'login') return 'Could not sign in. Check your details and try again.';
  if (action === 'signup') return 'Could not create your account. Please try again.';
  if (action === 'reset') return 'Could not send the reset email. Check the address and try again.';
  return 'Could not load or save your farmer profile. Please try again.';
}

function toUserProfile(authUser: FirebaseUser, data: DocumentData): UserProfile {
  const fullName = typeof data.fullName === 'string' && data.fullName.trim()
    ? data.fullName
    : authUser.displayName || 'Farmer';
  const mobileNumber = typeof data.mobileNumber === 'string'
    ? data.mobileNumber
    : authUser.phoneNumber || '';
  const preferredLanguage: Language = data.preferredLanguage === 'hi' ? 'hi' : 'en';
  const createdAt = data.createdAt instanceof Date
    ? data.createdAt.toISOString()
    : data.createdAt && typeof data.createdAt.toDate === 'function'
      ? data.createdAt.toDate().toISOString()
      : undefined;

  return {
    id: authUser.uid,
    uid: authUser.uid,
    email: authUser.email || '',
    fullName,
    full_name: fullName,
    mobileNumber,
    phone: mobileNumber,
    preferredLanguage,
    language: preferredLanguage,
    state: typeof data.state === 'string' ? data.state : '',
    district: typeof data.district === 'string' ? data.district : '',
    village: typeof data.village === 'string' ? data.village : '',
    createdAt,
    created_at: createdAt,
    role: 'farmer',
  };
}

function getFarmStorageKey(uid: string): string {
  return `agrimatter_farm_${uid}`;
}

function getCropStorageKey(uid: string): string {
  return `agrimatter_crop_${uid}`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [activeCrop, setActiveCropState] = useState<FarmerCrop | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const auth = firebaseAuth;
    const db = firestore;
    if (!firebaseConfigured || !auth || !db) {
      setAuthReady(true);
      return;
    }

    let active = true;
    let generation = 0;

    const unsubscribe = onAuthStateChanged(
      auth,
      (nextFirebaseUser) => {
        const currentGeneration = ++generation;
        setFirebaseUser(nextFirebaseUser);
        setAuthError(null);
        setIsAdmin(false);

        if (!nextFirebaseUser) {
          setUser(null);
          setFarm(null);
          setActiveCropState(null);
          setAuthReady(true);
          return;
        }

        setAuthReady(false);
        void Promise.all([
          getDoc(doc(db, 'users', nextFirebaseUser.uid)),
          getIdTokenResult(nextFirebaseUser),
        ]).then(([profileSnapshot, tokenResult]) => {
          if (!active || currentGeneration !== generation) return;
          if (!profileSnapshot.exists()) {
            setUser(null);
            setAuthError('Your Firebase account has no farmer profile. Sign up again or contact support.');
            setAuthReady(true);
            return;
          }

          setUser(toUserProfile(nextFirebaseUser, profileSnapshot.data()));
          setIsAdmin(tokenResult.claims.admin === true);

          const farmKey = getFarmStorageKey(nextFirebaseUser.uid);
          const cropKey = getCropStorageKey(nextFirebaseUser.uid);
          try {
            const storedFarm = localStorage.getItem(farmKey);
            const storedCrop = localStorage.getItem(cropKey);
            setFarm(storedFarm ? { ...MOCK_FARM, ...JSON.parse(storedFarm), user_id: nextFirebaseUser.uid } : { ...MOCK_FARM, user_id: nextFirebaseUser.uid });
            setActiveCropState(storedCrop ? JSON.parse(storedCrop) : { ...MOCK_FARMER_CROP, farm_id: `farm-${nextFirebaseUser.uid}` });
          } catch {
            setFarm({ ...MOCK_FARM, user_id: nextFirebaseUser.uid });
            setActiveCropState({ ...MOCK_FARMER_CROP, farm_id: `farm-${nextFirebaseUser.uid}` });
          }
          setAuthReady(true);
        }).catch((error: unknown) => {
          if (!active || currentGeneration !== generation) return;
          setUser(null);
          setAuthError(getAuthErrorMessage(error, 'profile'));
          setAuthReady(true);
        });
      },
      (error) => {
        if (!active) return;
        setAuthError(getAuthErrorMessage(error, 'profile'));
        setAuthReady(true);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signUpWithEmail = useCallback(async (
    email: string,
    password: string,
    fullName: string,
    mobileNumber: string
  ): Promise<AuthResult> => {
    if (!firebaseAuth || !firestore) {
      return { success: false, message: 'Firebase is not configured. Add its web-app settings before creating accounts.' };
    }

    let createdUser: FirebaseUser | null = null;
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const credential = await createUserWithEmailAndPassword(firebaseAuth, normalizedEmail, password);
      createdUser = credential.user;
      const profile = {
        uid: credential.user.uid,
        fullName: fullName.trim(),
        email: credential.user.email || normalizedEmail,
        mobileNumber: mobileNumber.replace(/\D/g, ''),
        preferredLanguage: 'en',
        createdAt: serverTimestamp(),
        role: 'farmer',
        state: '',
        district: '',
        village: '',
      };

      await setDoc(doc(firestore, 'users', credential.user.uid), profile);
      setUser(toUserProfile(credential.user, { ...profile, createdAt: new Date() }));
      setFirebaseUser(credential.user);
      setFarm({ ...MOCK_FARM, user_id: credential.user.uid });
      setActiveCropState({ ...MOCK_FARMER_CROP, farm_id: `farm-${credential.user.uid}` });
      setAuthError(null);
      setAuthReady(true);
      return { success: true, message: 'Your account has been created.' };
    } catch (error) {
      if (createdUser) {
        try {
          await deleteUser(createdUser);
        } catch {
          setAuthError('The profile could not be saved and the new account could not be rolled back. Contact support before trying again.');
          return { success: false, message: getAuthErrorMessage(error, 'profile') };
        }
      }
      return { success: false, message: getAuthErrorMessage(error, 'signup') };
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!firebaseAuth || !firestore) {
      return { success: false, message: 'Firebase is not configured. Add its web-app settings before signing in.' };
    }

    try {
      const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim().toLowerCase(), password);
      const profileSnapshot = await getDoc(doc(firestore, 'users', credential.user.uid));
      if (!profileSnapshot.exists()) {
        await firebaseSignOut(firebaseAuth);
        return { success: false, message: 'This account has no farmer profile. Please contact support.' };
      }
      setUser(toUserProfile(credential.user, profileSnapshot.data()));
      setFirebaseUser(credential.user);
      setAuthError(null);
      return { success: true, message: 'Signed in successfully.' };
    } catch (error) {
      return { success: false, message: getAuthErrorMessage(error, 'login') };
    }
  }, []);

  const sendPasswordResetEmail = useCallback(async (email: string): Promise<AuthResult> => {
    if (!firebaseAuth) {
      return { success: false, message: 'Firebase is not configured. Add its web-app settings before requesting a reset.' };
    }

    try {
      await firebaseSendPasswordResetEmail(firebaseAuth, email.trim().toLowerCase());
      return { success: true, message: 'If an account exists for this email, a password reset link will be sent.' };
    } catch (error) {
      const code = getErrorCode(error);
      if (code === 'auth/user-not-found') {
        return { success: true, message: 'If an account exists for this email, a password reset link will be sent.' };
      }
      return { success: false, message: getAuthErrorMessage(error, 'reset') };
    }
  }, []);

  const logout = useCallback(async () => {
    if (!firebaseAuth) return;
    try {
      await firebaseSignOut(firebaseAuth);
      setAuthModalOpen(false);
      setAuthError(null);
    } catch (error) {
      const message = getAuthErrorMessage(error, 'profile');
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const updateProfile = useCallback(async (changes: ProfileUpdate) => {
    if (!firebaseUser || !firestore || !user) {
      throw new Error('You must be signed in to update your farmer profile.');
    }

    const updates: Record<string, string> = {};
    const fullName = changes.fullName ?? changes.full_name;
    const mobileNumber = changes.mobileNumber ?? changes.phone;
    const preferredLanguage = changes.preferredLanguage ?? changes.language;
    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (mobileNumber !== undefined) updates.mobileNumber = mobileNumber.replace(/\D/g, '');
    if (preferredLanguage !== undefined) updates.preferredLanguage = preferredLanguage;
    if (changes.state !== undefined) updates.state = changes.state;
    if (changes.district !== undefined) updates.district = changes.district;
    if (changes.village !== undefined) updates.village = changes.village;
    if (Object.keys(updates).length === 0) return;

    try {
      await updateDoc(doc(firestore, 'users', firebaseUser.uid), updates);
      setUser((currentUser) => {
        if (!currentUser) return currentUser;
        const nextFullName = updates.fullName ?? currentUser.full_name;
        const nextMobileNumber = updates.mobileNumber ?? currentUser.phone ?? '';
        const nextLanguage = (updates.preferredLanguage as Language | undefined) ?? currentUser.language;
        return {
          ...currentUser,
          ...changes,
          full_name: nextFullName,
          fullName: nextFullName,
          phone: nextMobileNumber,
          mobileNumber: nextMobileNumber,
          language: nextLanguage,
          preferredLanguage: nextLanguage,
        };
      });
      setAuthError(null);
    } catch (error) {
      const message = getAuthErrorMessage(error, 'profile');
      setAuthError(message);
      throw new Error(message);
    }
  }, [firebaseUser, user]);

  const updateFarm = useCallback((changes: Partial<Farm>) => {
    if (!firebaseUser) throw new Error('You must be signed in to update farm details.');
    if (!farm) throw new Error('Farm details are not loaded yet. Please try again.');
    const updated = { ...farm, ...changes, user_id: firebaseUser.uid };
    localStorage.setItem(getFarmStorageKey(firebaseUser.uid), JSON.stringify(updated));
    setFarm(updated);
  }, [farm, firebaseUser]);

  const setActiveCrop = useCallback((crop: FarmerCrop) => {
    if (!firebaseUser) throw new Error('You must be signed in to update the active crop.');
    const updated = { ...crop, farm_id: `farm-${firebaseUser.uid}` };
    setActiveCropState(updated);
    localStorage.setItem(getCropStorageKey(firebaseUser.uid), JSON.stringify(updated));
  }, [firebaseUser]);

  return (
    <AuthContext.Provider value={{
      user,
      farm,
      activeCrop,
      isLoggedIn: !!firebaseUser,
      isAdmin,
      authReady,
      authError,
      firebaseConfigured,
      authModalOpen,
      openAuthModal: () => setAuthModalOpen(true),
      closeAuthModal: () => setAuthModalOpen(false),
      signUpWithEmail,
      loginWithEmail,
      sendPasswordResetEmail,
      logout,
      updateProfile,
      updateFarm,
      setActiveCrop,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
