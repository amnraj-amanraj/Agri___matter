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
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import { UserProfile, Farm, FarmerCrop, Language } from '@/types';
import { firebaseAuth, firebaseConfigured, firestore } from '@/lib/firebase';
import { deleteFarmerCrop, saveFarmerCrop, saveFarmerFarm } from '@/lib/farmer-data';

type AuthResult = { success: boolean; message: string };
type ProfileUpdate = Pick<
  Partial<UserProfile>,
  | 'full_name'
  | 'fullName'
  | 'phone'
  | 'mobileNumber'
  | 'address'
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
  updateFarm: (farm: Partial<Farm>) => Promise<void>;
  setActiveCrop: (crop: FarmerCrop, action?: 'add' | 'update', makeActive?: boolean) => Promise<void>;
  deleteCrop: (cropId: string, cropName?: string) => Promise<void>;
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
    address: typeof data.address === 'string' ? data.address : '',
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

function readLegacyRecord(key: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || 'null');
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function removeLegacyRecord(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn('Could not remove migrated local farm data:', error);
  }
}

function getMissingFarmFields(
  existing: Record<string, unknown>,
  legacy: Record<string, unknown>
): Record<string, unknown> {
  const farmFields = [
    'land_size',
    'land_unit',
    'irrigation_type',
    'latitude',
    'longitude',
    'soil_type',
    'soil_ph',
  ];

  return farmFields.reduce<Record<string, unknown>>((missing, field) => {
    const currentValue = existing[field];
    const legacyValue = legacy[field];
    const currentIsEmpty = currentValue === undefined
      || currentValue === null
      || (typeof currentValue === 'string' && currentValue.trim() === '');
    const legacyHasValue = legacyValue !== undefined
      && legacyValue !== null
      && !(typeof legacyValue === 'string' && legacyValue.trim() === '');

    if (currentIsEmpty && legacyHasValue) missing[field] = legacyValue;
    return missing;
  }, {});
}

function isCropRecord(value: Record<string, unknown>): boolean {
  const hasCropName = typeof value.crop_name === 'string' && value.crop_name.trim().length > 0;
  const hasCropId = typeof value.crop_id === 'string' && value.crop_id.trim().length > 0;
  return (hasCropName || hasCropId)
    && typeof value.sowing_date === 'string'
    && value.sowing_date.trim().length > 0;
}

function hasSameCropRecord(
  existing: DocumentData,
  legacy: Record<string, unknown>
): boolean {
  const existingCrop = typeof existing.crop_name === 'string'
    ? existing.crop_name.trim().toLocaleLowerCase()
    : '';
  const legacyCrop = typeof legacy.crop_name === 'string'
    ? legacy.crop_name.trim().toLocaleLowerCase()
    : '';
  const existingCropId = typeof existing.crop_id === 'string' ? existing.crop_id : '';
  const legacyCropId = typeof legacy.crop_id === 'string' ? legacy.crop_id : '';

  return existing.sowing_date === legacy.sowing_date
    && Boolean((existingCrop && legacyCrop && existingCrop === legacyCrop)
      || (existingCropId && legacyCropId && existingCropId === legacyCropId));
}

function createRecordId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `crop-${Date.now()}-${Math.random().toString(36).slice(2)}`;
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
          void Promise.all([
            getDoc(doc(db, 'users', nextFirebaseUser.uid, 'farms', 'current')),
            getDocs(collection(db, 'users', nextFirebaseUser.uid, 'crops')),
          ]).then(async ([farmSnapshot, cropSnapshot]) => {
            if (!active || currentGeneration !== generation) return;

            const farmRef = doc(db, 'users', nextFirebaseUser.uid, 'farms', 'current');
            const legacyFarm = readLegacyRecord(farmKey);
            let farmData: Record<string, unknown> = farmSnapshot.exists()
              ? farmSnapshot.data()
              : {};
            if (legacyFarm) {
              const missingFarmFields = getMissingFarmFields(farmData, legacyFarm);
              if (Object.keys(missingFarmFields).length > 0) {
                await setDoc(farmRef, {
                  ...missingFarmFields,
                  id: 'current',
                  user_id: nextFirebaseUser.uid,
                }, { merge: true });
                farmData = { ...farmData, ...missingFarmFields };
              }
            }
            removeLegacyRecord(farmKey);

            let cropData: Record<string, unknown> | null = null;
            let cropId = '';
            const legacyCrop = readLegacyRecord(cropKey);
            const existingLegacyCrop = legacyCrop
              ? cropSnapshot.docs.find((item) => item.id === legacyCrop.id && isCropRecord(item.data()))
                || cropSnapshot.docs.find((item) => hasSameCropRecord(item.data(), legacyCrop))
              : undefined;
            const activeCropSnapshot = cropSnapshot.docs.find((item) => item.data().isActive === true && isCropRecord(item.data()))
              || cropSnapshot.docs.find((item) => isCropRecord(item.data()));
            if (activeCropSnapshot) {
              cropData = activeCropSnapshot.data();
              cropId = activeCropSnapshot.id;
            }
            if (legacyCrop && isCropRecord(legacyCrop) && !existingLegacyCrop) {
              const proposedId = typeof legacyCrop.id === 'string' && !legacyCrop.id.includes('/')
                ? legacyCrop.id
                : createRecordId();
              cropId = cropSnapshot.docs.some((item) => item.id === proposedId)
                ? createRecordId()
                : proposedId;
              const shouldBeActive = !activeCropSnapshot;
              cropData = { ...legacyCrop, id: cropId, farm_id: 'current', isActive: shouldBeActive };
              await setDoc(doc(db, 'users', nextFirebaseUser.uid, 'crops', cropId), cropData);
            }
            if (!legacyCrop || isCropRecord(legacyCrop)) {
              removeLegacyRecord(cropKey);
            } else {
              console.warn('Legacy crop data has an unsupported format and was kept on this device.');
            }

            if (!cropData && existingLegacyCrop && isCropRecord(existingLegacyCrop.data())) {
              cropData = existingLegacyCrop.data();
              cropId = existingLegacyCrop.id;
            }

            if (!active || currentGeneration !== generation) return;
            setFarm(Object.keys(farmData).length > 0
              ? { ...farmData, id: 'current', user_id: nextFirebaseUser.uid } as Farm
              : null);
            setActiveCropState(cropData
              ? { ...cropData, id: cropId, farm_id: 'current' } as FarmerCrop
              : null);
            setAuthReady(true);
          }).catch((error: unknown) => {
            if (!active || currentGeneration !== generation) return;
            console.error('Could not load farm and crop preferences from Firestore:', error);
            setFarm(null);
            setActiveCropState(null);
            setAuthReady(true);
          });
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
      setFarm(null);
      setActiveCropState(null);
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
    if (changes.address !== undefined) updates.address = changes.address.trim();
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

  const updateFarm = useCallback(async (changes: Partial<Farm>) => {
    if (!firebaseUser) throw new Error('You must be signed in to update farm details.');
    const updated = { ...farm, ...changes, id: 'current', user_id: firebaseUser.uid };
    await saveFarmerFarm(firebaseUser.uid, changes, {
      category: changes.soil_type ? 'soil' : 'farm',
      title: changes.soil_type ? 'Soil information updated' : 'Farm information updated',
    });
    setFarm(updated);
  }, [farm, firebaseUser]);

  const setActiveCrop = useCallback(async (
    crop: FarmerCrop,
    action: 'add' | 'update' = 'update',
    makeActive = true
  ) => {
    if (!firebaseUser) throw new Error('You must be signed in to update the active crop.');
    const updated = { ...crop, farm_id: 'current' };
    await saveFarmerCrop(firebaseUser.uid, updated, {
      category: 'crop',
      title: `${action === 'add' ? 'Added' : 'Updated'} crop: ${updated.crop_name || 'Crop'}`,
    }, makeActive);
    if (makeActive || activeCrop?.id === updated.id) setActiveCropState(updated);
  }, [activeCrop, firebaseUser]);

  const deleteCrop = useCallback(async (cropId: string, cropName?: string) => {
    if (!firebaseUser) throw new Error('You must be signed in to delete a crop.');
    await deleteFarmerCrop(firebaseUser.uid, cropId, {
      category: 'crop',
      title: `Deleted crop: ${cropName || 'Crop'}`,
    });
    setActiveCropState((currentCrop) => currentCrop?.id === cropId ? null : currentCrop);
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
      deleteCrop,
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
