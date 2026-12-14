'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Clock3,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  WeatherForecast,
  WeatherFreshness,
  WeatherLocation,
  WeatherLocationCandidate,
} from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface WeatherLocationPickerProps {
  location: WeatherLocation | null;
  weather: WeatherForecast | null;
  freshness: WeatherFreshness;
  loading: boolean;
  searching: boolean;
  candidates: WeatherLocationCandidate[];
  error: string | null;
  locationSaveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  locationSaveError?: string | null;
  profileLocation: string;
  onSelectLocation: (candidate: WeatherLocationCandidate, source: WeatherLocation['source']) => void;
  onRequestCurrentLocation: () => Promise<void>;
  onSearchLocations: (query: string) => Promise<void>;
  onRefresh: () => void;
  onClearError: () => void;
}

export function WeatherLocationPicker({
  location,
  weather,
  freshness,
  loading,
  searching,
  candidates,
  error,
  locationSaveStatus = 'idle',
  locationSaveError = null,
  profileLocation,
  onSelectLocation,
  onRequestCurrentLocation,
  onSearchLocations,
  onRefresh,
  onClearError,
}: WeatherLocationPickerProps) {
  const [query, setQuery] = useState(profileLocation);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [candidateSource, setCandidateSource] = useState<WeatherLocation['source']>('manual');

  useEffect(() => {
    if (!query && profileLocation) setQuery(profileLocation);
  }, [profileLocation, query]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGpsError(null);
    onClearError();
    setCandidateSource(
      profileLocation && query.trim().toLocaleLowerCase() === profileLocation.trim().toLocaleLowerCase()
        ? 'profile'
        : 'manual'
    );
    await onSearchLocations(query);
  };

  const handleGps = async () => {
    setGpsError(null);
    onClearError();
    try {
      await onRequestCurrentLocation();
    } catch (requestError) {
      setGpsError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not determine your location. Search manually instead.'
      );
    }
  };

  const statusText = freshness === 'live'
    ? 'Live weather data'
    : freshness === 'cached'
      ? 'Cached weather data'
      : 'Weather data unavailable';
  const updatedAt = weather ? new Date(weather.fetchedAt) : null;

  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-agri-green-900">
            <MapPin className="h-5 w-5 text-agri-green-700" />
            Weather location
          </h2>
          <p className="mt-1 text-xs text-gray-600">
            {location?.label || 'Choose a location to see its local forecast.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-600">
          <span className={`rounded-full px-2.5 py-1 ${
            freshness === 'live'
              ? 'bg-emerald-100 text-emerald-800'
              : freshness === 'cached'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-gray-100 text-gray-600'
          }`}>
            {statusText}
          </span>
          {updatedAt && Number.isFinite(updatedAt.getTime()) && (
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3.5 w-3.5" />
              Updated {updatedAt.toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
            </span>
          )}
        </div>
      </div>

      {location && locationSaveStatus === 'saving' && (
        <p role="status" className="text-xs font-semibold text-slate-600">
          Saving your preferred location to your Firebase account…
        </p>
      )}
      {location && locationSaveStatus === 'saved' && (
        <p role="status" className="text-xs font-semibold text-emerald-800">
          Your preferred weather location is saved to your Firebase account.
        </p>
      )}
      {locationSaveError && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {locationSaveError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr]">
        <Button
          type="button"
          variant="outline"
          onClick={handleGps}
          disabled={loading}
          className="w-full sm:w-auto"
        >
          <LocateFixed className="mr-2 h-4 w-4" />
          Use current location
        </Button>

        <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="weather-location-search" className="sr-only">
            Search village, town, or district
          </label>
          <input
            id="weather-location-search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              onClearError();
            }}
            placeholder="Search village, town, or district"
            autoComplete="off"
            className="min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-agri-green-600 focus:ring-2 focus:ring-agri-green-200"
          />
          <Button type="submit" disabled={searching || query.trim().length < 2} className="shrink-0">
            <Search className="mr-2 h-4 w-4" />
            {searching ? 'Searching...' : 'Search'}
          </Button>
        </form>
      </div>

      {candidates.length > 0 && (
        <div className="space-y-2" aria-label="Location search results">
          <p className="text-xs font-bold text-gray-600">Choose the matching location:</p>
          <div className="flex flex-wrap gap-2">
            {candidates.map((candidate) => (
              <button
                key={`${candidate.latitude},${candidate.longitude}`}
                type="button"
                onClick={() => onSelectLocation(candidate, candidateSource)}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-left text-xs font-semibold text-agri-green-900 hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-agri-green-500"
              >
                {candidate.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {(error || gpsError) && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {gpsError || error}
        </div>
      )}

      {freshness === 'cached' && error && (
        <p className="text-xs text-amber-800">
          The latest refresh failed; the previously fetched forecast is shown.
        </p>
      )}

      {location && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <span className="text-xs text-gray-500">
            {location.source === 'gps'
              ? 'Location selected using GPS'
              : location.source === 'profile'
                ? 'Location selected from saved profile details'
                : 'Location selected by search'}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      )}
    </Card>
  );
}
