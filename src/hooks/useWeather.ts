'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import {
  WeatherForecast,
  WeatherFreshness,
  WeatherLocation,
  WeatherLocationCandidate,
} from '@/types';
import { fetchWeatherForLocation, searchWeatherLocations } from '@/lib/weather-client';

const WEATHER_REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export function useWeather() {
  const { user, authReady } = useAuth();
  const [location, setLocation] = useState<WeatherLocation | null>(null);
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [freshness, setFreshness] = useState<WeatherFreshness>('unavailable');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [locationCandidates, setLocationCandidates] = useState<WeatherLocationCandidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [locationReady, setLocationReady] = useState(false);
  const requestSequence = useRef(0);
  const locationSaveSequence = useRef(0);
  const currentLocation = useRef<WeatherLocation | null>(null);
  const [locationSaveStatus, setLocationSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [locationSaveError, setLocationSaveError] = useState<string | null>(null);
  const userId = user?.uid || user?.id;

  useEffect(() => {
    setLocationReady(false);
    currentLocation.current = null;
    setLocation(null);
    setWeather(null);
    setFreshness('unavailable');
    setError(null);
    setLocationSaveStatus('idle');
    setLocationSaveError(null);
    if (!authReady) return;

    if (!userId) {
      setLocationReady(true);
      return;
    }

    if (!firestore) {
      const cachedLocation = readCachedLocation(userId);
      currentLocation.current = cachedLocation;
      setLocation(cachedLocation);
      setLocationSaveStatus(cachedLocation ? 'error' : 'idle');
      setLocationSaveError(cachedLocation ? 'Firebase is unavailable; this location is only saved on this device.' : null);
      setLocationReady(true);
      return;
    }

    let active = true;
    let migrationStarted = false;
    const locationRef = doc(firestore, 'users', userId, 'preferences', 'weather');
    const unsubscribe = onSnapshot(locationRef, (snapshot) => {
      if (!active) return;

      const savedLocation: unknown = snapshot.exists() ? snapshot.data().location : null;
      if (isWeatherLocation(savedLocation)) {
        if (!sameLocation(currentLocation.current, savedLocation)) {
          currentLocation.current = savedLocation;
          setLocation(savedLocation);
          setWeather(null);
          setFreshness('unavailable');
        }
        cacheLocation(userId, savedLocation);
        setLocationSaveStatus('saved');
        setLocationSaveError(null);
      } else if (!snapshot.exists() && !migrationStarted) {
        migrationStarted = true;
        const cachedLocation = readCachedLocation(userId);
        currentLocation.current = cachedLocation;
        setLocation(cachedLocation);
        if (cachedLocation) {
          setLocationSaveStatus('saving');
          void setDoc(locationRef, {
            location: cachedLocation,
            updatedAt: serverTimestamp(),
          }, { merge: true }).catch((saveError: unknown) => {
            console.error('Could not migrate the saved weather location to Firestore:', saveError);
            if (!active) return;
            setLocationSaveStatus('error');
            setLocationSaveError('Your location is available on this device but could not be saved to your Firebase account.');
          });
        }
      } else if (snapshot.exists()) {
        currentLocation.current = null;
        setLocation(null);
        setLocationSaveStatus('error');
        setLocationSaveError('The saved weather location is invalid. Choose a location again.');
      } else {
        currentLocation.current = null;
        setLocation(null);
      }

      setLocationReady(true);
    }, (loadError) => {
      console.error('Could not load the preferred weather location from Firestore:', loadError);
      if (!active) return;
      const cachedLocation = readCachedLocation(userId);
      currentLocation.current = cachedLocation;
      setLocation(cachedLocation);
      setLocationSaveStatus(cachedLocation ? 'error' : 'idle');
      setLocationSaveError('Could not sync your preferred location from Firebase. You can still choose a location for this session.');
      setLocationReady(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authReady, userId]);

  const refresh = useCallback(async (forceRefresh = false) => {
    if (!location) return;

    const requestId = ++requestSequence.current;
    setLoading(true);
    try {
      const result = await fetchWeatherForLocation(location, forceRefresh);
      if (requestSequence.current !== requestId) return;
      setWeather(result.weather);
      setFreshness(result.freshness);
      setError(result.refreshError || null);
    } catch (refreshError) {
      if (requestSequence.current !== requestId) return;
      setFreshness((current) => current === 'unavailable' ? 'unavailable' : 'cached');
      setError(
        refreshError instanceof Error
          ? refreshError.message
          : 'Weather data is temporarily unavailable.'
      );
    } finally {
      if (requestSequence.current === requestId) setLoading(false);
    }
  }, [location]);

  useEffect(() => {
    if (!locationReady || !location) return;

    void refresh();
    const intervalId = window.setInterval(() => {
      void refresh(true);
    }, WEATHER_REFRESH_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      requestSequence.current += 1;
    };
  }, [location, locationReady, refresh]);

  const selectLocation = useCallback((candidate: WeatherLocationCandidate, source: WeatherLocation['source']) => {
    requestSequence.current += 1;
    const saveRequestId = ++locationSaveSequence.current;
    const nextLocation: WeatherLocation = { ...candidate, source };
    currentLocation.current = nextLocation;
    setLocation(nextLocation);
    setWeather(null);
    setFreshness('unavailable');
    setError(null);
    setLocationSaveError(null);
    setLocationCandidates([]);

    if (!userId) {
      setLocationSaveStatus('error');
      setLocationSaveError('Sign in to save this preferred location to your Firebase account. It is selected for this page only.');
      return;
    }

    if (!firestore) {
      setLocationSaveStatus('error');
      setLocationSaveError('Location selected for this session, but Firebase is unavailable to save your preference.');
      return;
    }

    cacheLocation(userId, nextLocation);
    setLocationSaveStatus('saving');
    void setDoc(doc(firestore, 'users', userId, 'preferences', 'weather'), {
      location: nextLocation,
      updatedAt: serverTimestamp(),
    }, { merge: true }).then(() => {
      if (locationSaveSequence.current === saveRequestId) setLocationSaveStatus('saved');
    }).catch((saveError: unknown) => {
      console.error('Could not save the preferred weather location to Firestore:', saveError);
      if (locationSaveSequence.current !== saveRequestId) return;
      setLocationSaveStatus('error');
      setLocationSaveError('Location selected for this session, but could not be saved to your Firebase account.');
    });
  }, [userId]);

  const requestCurrentLocation = useCallback(() => new Promise<void>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location access is not available in this browser. Search for your location instead.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        selectLocation({
          latitude,
          longitude,
          label: `Current GPS location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`,
        }, 'gps');
        resolve();
      },
      (geoError) => {
        const message = geoError.code === geoError.PERMISSION_DENIED
          ? 'Location permission was denied. Search for your village, town, or district instead.'
          : geoError.code === geoError.TIMEOUT
            ? 'Could not get your location in time. Try again or search manually.'
            : 'Could not determine your location. Search manually instead.';
        reject(new Error(message));
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 }
    );
  }), [selectLocation]);

  const searchLocations = useCallback(async (query: string) => {
    setSearching(true);
    setError(null);
    setLocationCandidates([]);

    try {
      const candidates = await searchWeatherLocations(query);
      setLocationCandidates(candidates);
      if (candidates.length === 0) {
        setError('No matching Indian locations were found. Try a nearby town or district.');
      }
    } catch (searchError) {
      setError(
        searchError instanceof Error
          ? searchError.message
          : 'Could not search for that location.'
      );
    } finally {
      setSearching(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setLocationCandidates([]);
  }, []);

  return {
    location,
    weather,
    freshness,
    loading,
    searching,
    locationCandidates,
    error,
    locationReady,
    locationSaveStatus,
    locationSaveError,
    selectLocation,
    requestCurrentLocation,
    searchLocations,
    clearError,
    refresh: () => refresh(true),
  };
}

function getLocationStorageKey(userId: string): string {
  return `agrimatter_weather_location_${userId}`;
}

function readCachedLocation(userId: string): WeatherLocation | null {
  try {
    const saved = window.localStorage.getItem(getLocationStorageKey(userId));
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    return isWeatherLocation(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function cacheLocation(userId: string, location: WeatherLocation): void {
  try {
    window.localStorage.setItem(getLocationStorageKey(userId), JSON.stringify(location));
  } catch (error) {
    console.warn('Could not cache the preferred weather location on this device:', error);
  }
}

function isWeatherLocation(value: unknown): value is WeatherLocation {
  if (!value || typeof value !== 'object') return false;
  const location = value as Partial<WeatherLocation>;
  return typeof location.latitude === 'number'
    && Number.isFinite(location.latitude)
    && location.latitude >= -90
    && location.latitude <= 90
    && typeof location.longitude === 'number'
    && Number.isFinite(location.longitude)
    && location.longitude >= -180
    && location.longitude <= 180
    && typeof location.label === 'string'
    && ['gps', 'manual', 'profile'].includes(location.source || '');
}

function sameLocation(
  current: WeatherLocation | null,
  next: WeatherLocation
): boolean {
  return current?.latitude === next.latitude
    && current.longitude === next.longitude
    && current.label === next.label
    && current.source === next.source;
}
