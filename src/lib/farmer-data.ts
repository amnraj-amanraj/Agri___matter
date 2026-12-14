import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { Farm, FarmerCrop, SoilReport } from '@/types';

interface ActivityInput {
  category: 'farm' | 'crop' | 'soil' | 'crop-check' | 'task';
  title: string;
  detail?: string;
}

interface CropCheckInput {
  cropName: string;
  symptoms: string[];
  nextStep: string;
}

function getFirestore() {
  if (!firestore) {
    throw new Error('Firebase is not configured. Your information could not be saved.');
  }
  return firestore;
}

function addActivityToBatch(
  batch: ReturnType<typeof writeBatch>,
  uid: string,
  activity: ActivityInput
) {
  const activityRef = doc(collection(getFirestore(), 'users', uid, 'activities'));
  batch.set(activityRef, {
    ...activity,
    createdAt: serverTimestamp(),
  });
}

export async function saveFarmerFarm(
  uid: string,
  changes: Partial<Farm>,
  activity: ActivityInput
): Promise<void> {
  const db = getFirestore();
  const batch = writeBatch(db);
  const farmRef = doc(db, 'users', uid, 'farms', 'current');

  batch.set(farmRef, {
    id: 'current',
    user_id: uid,
    ...changes,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  addActivityToBatch(batch, uid, activity);
  await batch.commit();
}

export async function saveFarmerCrop(
  uid: string,
  crop: FarmerCrop,
  activity: ActivityInput,
  makeActive = true
): Promise<void> {
  const db = getFirestore();
  const batch = writeBatch(db);
  const cropRef = doc(db, 'users', uid, 'crops', crop.id);

  if (makeActive) {
    const existingCrops = await getDocs(collection(db, 'users', uid, 'crops'));
    existingCrops.docs.forEach((existingCrop) => {
      if (existingCrop.id !== crop.id && existingCrop.data().isActive === true) {
        batch.update(existingCrop.ref, {
          isActive: false,
          updatedAt: serverTimestamp(),
        });
      }
    });
  }

  batch.set(cropRef, {
    ...crop,
    ...(makeActive ? { isActive: true } : {}),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  addActivityToBatch(batch, uid, activity);
  await batch.commit();
}

export async function deleteFarmerCrop(
  uid: string,
  cropId: string,
  activity: ActivityInput
): Promise<void> {
  const db = getFirestore();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', uid, 'crops', cropId));
  addActivityToBatch(batch, uid, activity);
  await batch.commit();
}

export async function saveSoilReport(
  uid: string,
  report: Omit<SoilReport, 'id' | 'farm_id'>
): Promise<void> {
  const db = getFirestore();
  const reportRef = doc(collection(db, 'users', uid, 'soilReports'));
  await writeBatch(db)
    .set(reportRef, {
      ...report,
      farm_id: 'current',
      createdAt: serverTimestamp(),
    })
    .commit();
}

export async function recordCropHealthCheck(
  uid: string,
  check: CropCheckInput,
  activity: ActivityInput
): Promise<void> {
  const db = getFirestore();
  const batch = writeBatch(db);
  const checkRef = doc(collection(db, 'users', uid, 'diseaseChecks'));

  batch.set(checkRef, {
    cropName: check.cropName,
    symptoms: check.symptoms,
    nextStep: check.nextStep,
    createdAt: serverTimestamp(),
  });
  addActivityToBatch(batch, uid, activity);
  await batch.commit();
}

export async function recordFarmerActivity(
  uid: string,
  activity: ActivityInput
): Promise<void> {
  const batch = writeBatch(getFirestore());
  addActivityToBatch(batch, uid, activity);
  await batch.commit();
}
