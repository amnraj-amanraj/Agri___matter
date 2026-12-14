import {
  WeatherForecast,
  WeatherFreshness,
  WeatherLocation,
  WeatherLocationCandidate,
} from '@/types';

const WEATHER_CACHE_DURATION_MS = 15 * 60 * 1000;

interface CachedWeather {
  weather: WeatherForecast;
  cachedAt: number;
}

export interface WeatherFetchResult {
  weather: WeatherForecast;
  freshness: Exclude<WeatherFreshness, 'unavailable'>;
  refreshError?: string;
}

interface WeatherApiResponse {
  success?: boolean;
  weather?: WeatherForecast;
  locations?: WeatherLocationCandidate[];
  error?: string;
}

const weatherCache = new Map<string, CachedWeather>();
const inFlightRequests = new Map<string, Promise<WeatherForecast>>();

export async function fetchWeatherForLocation(
  location: WeatherLocation,
  forceRefresh = false
): Promise<WeatherFetchResult> {
  const cacheKey = getCacheKey(location);
  const cached = weatherCache.get(cacheKey);

  if (!forceRefresh && cached && Date.now() - cached.cachedAt < WEATHER_CACHE_DURATION_MS) {
    return {
      weather: { ...cached.weather, location: location.label },
      freshness: 'cached',
    };
  }

  try {
    const pending = inFlightRequests.get(cacheKey);
    const weather = pending
      ? await pending
      : await fetchWeatherFromApi(location, cacheKey);

    return {
      weather: { ...weather, location: location.label },
      freshness: 'live',
    };
  } catch (error) {
    const latestCached = weatherCache.get(cacheKey);
    if (latestCached) {
      return {
        weather: { ...latestCached.weather, location: location.label },
        freshness: 'cached',
        refreshError: getErrorMessage(error),
      };
    }

    throw error;
  }
}

export async function searchWeatherLocations(query: string): Promise<WeatherLocationCandidate[]> {
  const params = new URLSearchParams({ q: query });
  const response = await fetch(`/api/weather/location?${params.toString()}`, { cache: 'no-store' });
  const payload = await readApiResponse(response);

  if (!response.ok || !payload.success || !payload.locations) {
    throw new Error(payload.error || 'Could not search for that location.');
  }

  return payload.locations;
}

async function fetchWeatherFromApi(location: WeatherLocation, cacheKey: string): Promise<WeatherForecast> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 9_000);
  const params = new URLSearchParams({
    lat: String(location.latitude),
    lng: String(location.longitude),
  });

  const request = (async () => {
    try {
      const response = await fetch(`/api/weather?${params.toString()}`, {
        signal: controller.signal,
        cache: 'no-store',
      });
      const payload = await readApiResponse(response);

      if (!response.ok || !payload.success || !payload.weather) {
        throw new Error(payload.error || 'Weather data is temporarily unavailable.');
      }

      const weather = payload.weather;
      weatherCache.set(cacheKey, { weather, cachedAt: Date.now() });
      return weather;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('The weather request timed out. Please try again.');
      }
      throw error;
    } finally {
      window.clearTimeout(timer);
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, request);
  return request;
}

async function readApiResponse(response: Response): Promise<WeatherApiResponse> {
  try {
    return await response.json() as WeatherApiResponse;
  } catch {
    throw new Error('The server returned an invalid weather response.');
  }
}

function getCacheKey(location: WeatherLocation): string {
  return `${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}`;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Weather data is temporarily unavailable.';
}
