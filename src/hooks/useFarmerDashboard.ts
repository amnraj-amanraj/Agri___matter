'use client';

import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { CropStatus, Farm, FarmerCrop, SoilReport } from '@/types';

export interface FarmerActivity {
  id: string;
  category: string;
  title: string;
  detail?: string;
  createdAt: Date | null;
}

export interface FarmerDiseaseCheck {
  id: string;
  cropName: string;
  symptoms: string[];
  nextStep: string;
  createdAt: Date | null;
}

export interface FarmerDashboardProfile {
  fullName: string;
  email: string;
  mobileNumber: string;
  address: string;
  state: string;
  district: string;
  village: string;
}

interface FarmerDashboardState {
  profile: FarmerDashboardProfile | null;
  farm: Farm | null;
  crops: FarmerCrop[];
  soilReports: SoilReport[];
  activities: FarmerActivity[];
  diseaseChecks: FarmerDiseaseCheck[];
  loading: boolean;
  error: string | null;
}

const initialState: FarmerDashboardState = {
  profile: null,
  farm: null,
  crops: [],
  soilReports: [],
  activities: [],
  diseaseChecks: [],
  loading: true,
  error: null,
};

const cropStages = ['Sowing', 'Vegetative', 'Flowering', 'Harvesting'] as const;
const irrigationTypes = ['Rainfed', 'Borewell', 'Canal', 'Drip', 'Sprinkler'] as const;
const soilTypes = ['Clay', 'Loam', 'Sandy', 'Black', 'Red', 'Alluvial'] as const;
const landUnits = ['acres', 'hectares'] as const;
const cropStatuses = ['planned', 'growing', 'harvested', 'failed'] as const;

export function useFarmerDashboard(userId: string | undefined, authReady: boolean) {
  const [state, setState] = useState<FarmerDashboardState>(initialState);

  useEffect(() => {
    if (!authReady) {
      setState({ ...initialState, loading: true });
      return;
    }

    if (!userId) {
      setState({ ...initialState, loading: false });
      return;
    }

    if (!firestore) {
      setState({
        ...initialState,
        loading: false,
        error: 'Firebase is not configured. Dashboard records cannot be loaded.',
      });
      return;
    }

    const db = firestore;
    let active = true;
    const pendingSources = new Set(['profile', 'farm', 'crops', 'soil', 'activities', 'checks']);
    setState({ ...initialState, loading: true });

    const markReady = (source: string) => {
      pendingSources.delete(source);
      if (active) {
        setState((current) => ({ ...current, loading: pendingSources.size > 0 }));
      }
    };

    const markError = (source: string) => (error: Error) => {
      console.error(`Farmer dashboard ${source} listener failed:`, error);
      if (active) {
        setState((current) => ({
          ...current,
          error: current.error || 'Some dashboard information could not be loaded. Please refresh and try again.',
        }));
      }
      markReady(source);
    };

    const subscriptions = [
      onSnapshot(
        doc(db, 'users', userId),
        (snapshot) => {
          if (active) {
            setState((current) => ({
              ...current,
              profile: snapshot.exists() ? readProfile(snapshot.data()) : null,
            }));
          }
          markReady('profile');
        },
        markError('profile')
      ),
      onSnapshot(
        doc(db, 'users', userId, 'farms', 'current'),
        (snapshot) => {
          if (active) {
            setState((current) => ({
              ...current,
              farm: snapshot.exists() ? readFarm(snapshot.data(), userId) : null,
            }));
          }
          markReady('farm');
        },
        markError('farm')
      ),
      onSnapshot(
        collection(db, 'users', userId, 'crops'),
        (snapshot) => {
          if (active) {
            const crops = snapshot.docs
              .map(readCrop)
              .filter((crop): crop is FarmerCrop => crop !== null)
              .sort((a, b) => b.sowing_date.localeCompare(a.sowing_date));
            setState((current) => ({ ...current, crops }));
          }
          markReady('crops');
        },
        markError('crops')
      ),
      onSnapshot(
        query(
          collection(db, 'users', userId, 'soilReports'),
          orderBy('createdAt', 'desc'),
          limit(10)
        ),
        (snapshot) => {
          if (active) {
            const reports = snapshot.docs
              .map(readSoilReport)
              .filter((report): report is SoilReport => report !== null);
            setState((current) => ({ ...current, soilReports: reports }));
          }
          markReady('soil');
        },
        markError('soil')
      ),
      onSnapshot(
        query(
          collection(db, 'users', userId, 'activities'),
          orderBy('createdAt', 'desc'),
          limit(8)
        ),
        (snapshot) => {
          if (active) {
            setState((current) => ({
              ...current,
              activities: snapshot.docs.map(readActivity).filter((item): item is FarmerActivity => item !== null),
            }));
          }
          markReady('activities');
        },
        markError('activities')
      ),
      onSnapshot(
        query(
          collection(db, 'users', userId, 'diseaseChecks'),
          orderBy('createdAt', 'desc'),
          limit(6)
        ),
        (snapshot) => {
          if (active) {
            setState((current) => ({
              ...current,
              diseaseChecks: snapshot.docs.map(readDiseaseCheck).filter((item): item is FarmerDiseaseCheck => item !== null),
            }));
          }
          markReady('checks');
        },
        markError('checks')
      ),
    ];

    return () => {
      active = false;
      subscriptions.forEach((unsubscribe) => unsubscribe());
    };
  }, [authReady, userId]);

  return state;
}

function readFarm(data: DocumentData, userId: string): Farm {
  const farm: Farm = { id: 'current', user_id: userId };
  if (typeof data.land_size === 'number' && Number.isFinite(data.land_size)) farm.land_size = data.land_size;
  if (isOneOf(data.land_unit, landUnits)) farm.land_unit = data.land_unit;
  if (isOneOf(data.irrigation_type, irrigationTypes)) farm.irrigation_type = data.irrigation_type;
  if (isOneOf(data.soil_type, soilTypes)) farm.soil_type = data.soil_type;
  if (typeof data.soil_ph === 'number' && Number.isFinite(data.soil_ph)) farm.soil_ph = data.soil_ph;
  if (typeof data.latitude === 'number' && Number.isFinite(data.latitude)) farm.latitude = data.latitude;
  if (typeof data.longitude === 'number' && Number.isFinite(data.longitude)) farm.longitude = data.longitude;
  return farm;
}

function readProfile(data: DocumentData): FarmerDashboardProfile {
  return {
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    email: typeof data.email === 'string' ? data.email : '',
    mobileNumber: typeof data.mobileNumber === 'string' ? data.mobileNumber : '',
    address: typeof data.address === 'string' ? data.address : '',
    state: typeof data.state === 'string' ? data.state : '',
    district: typeof data.district === 'string' ? data.district : '',
    village: typeof data.village === 'string' ? data.village : '',
  };
}

function readCrop(snapshot: QueryDocumentSnapshot<DocumentData>): FarmerCrop | null {
  const data = snapshot.data();
  if (
    typeof data.crop_name !== 'string'
    || !data.crop_name.trim()
    || !isOneOf(data.crop_stage, cropStages)
    || typeof data.sowing_date !== 'string'
  ) {
    return null;
  }
  const crop: FarmerCrop = {
    id: snapshot.id,
    farm_id: typeof data.farm_id === 'string' ? data.farm_id : 'current',
    crop_id: typeof data.crop_id === 'string' ? data.crop_id : '',
    crop_name: data.crop_name,
    crop_stage: data.crop_stage,
    sowing_date: data.sowing_date,
  };
  if (typeof data.crop_variety === 'string') crop.crop_variety = data.crop_variety;
  if (typeof data.expected_harvest_date === 'string') crop.expected_harvest_date = data.expected_harvest_date;
  if (typeof data.field_size === 'number' && Number.isFinite(data.field_size)) crop.field_size = data.field_size;
  if (isOneOf(data.field_size_unit, landUnits)) crop.field_size_unit = data.field_size_unit;
  if (isOneOf(data.status, cropStatuses)) crop.status = data.status;
  return crop;
}

function readSoilReport(snapshot: QueryDocumentSnapshot<DocumentData>): SoilReport | null {
  const data = snapshot.data();
  if (
    typeof data.ph !== 'number'
    || typeof data.nitrogen !== 'number'
    || typeof data.phosphorus !== 'number'
    || typeof data.potassium !== 'number'
    || typeof data.report_date !== 'string'
  ) {
    return null;
  }
  return {
    id: snapshot.id,
    farm_id: typeof data.farm_id === 'string' ? data.farm_id : 'current',
    ph: data.ph,
    nitrogen: data.nitrogen,
    phosphorus: data.phosphorus,
    potassium: data.potassium,
    report_date: data.report_date,
  };
}

function readActivity(snapshot: QueryDocumentSnapshot<DocumentData>): FarmerActivity | null {
  const data = snapshot.data();
  if (typeof data.category !== 'string' || typeof data.title !== 'string') return null;
  return {
    id: snapshot.id,
    category: data.category,
    title: data.title,
    detail: typeof data.detail === 'string' ? data.detail : undefined,
    createdAt: toDate(data.createdAt),
  };
}

function readDiseaseCheck(snapshot: QueryDocumentSnapshot<DocumentData>): FarmerDiseaseCheck | null {
  const data = snapshot.data();
  if (
    typeof data.cropName !== 'string'
    || !Array.isArray(data.symptoms)
    || !data.symptoms.every((symptom: unknown) => typeof symptom === 'string')
    || typeof data.nextStep !== 'string'
  ) {
    return null;
  }
  return {
    id: snapshot.id,
    cropName: data.cropName,
    symptoms: data.symptoms,
    nextStep: data.nextStep,
    createdAt: toDate(data.createdAt),
  };
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'string') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    const date: unknown = value.toDate();
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
  }
  return null;
}

function isOneOf<const T extends readonly string[]>(value: unknown, values: T): value is T[number] {
  return typeof value === 'string' && values.includes(value);
}
