'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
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
  const userId = user?.uid || user?.id;

  useEffect(() => {
    setLocationReady(false);
    setLocation(null);
    setWeather(null);
    setFreshness('unavailable');
    setError(null);
    if (!authReady) return;

    if (!userId) {
      setLocationReady(true);
      return;
    }

    try {
      const saved = window.localStorage.getItem(getLocationStorageKey(userId));
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isWeatherLocation(parsed)) {
          setLocation(parsed);
        } else {
          setError('Your saved weather location is invalid. Choose a location again.');
        }
      }
    } catch {
      setError('Could not read your saved weather location. Choose a location again.');
    } finally {
      setLocationReady(true);
    }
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
    const nextLocation: WeatherLocation = { ...candidate, source };
    setLocation(nextLocation);
    setWeather(null);
    setFreshness('unavailable');
    setError(null);
    setLocationCandidates([]);

    if (userId) {
      try {
        window.localStorage.setItem(getLocationStorageKey(userId), JSON.stringify(nextLocation));
      } catch {
        setError('Location selected, but it could not be saved on this device.');
      }
    }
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
