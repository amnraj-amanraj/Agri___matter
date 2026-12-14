import { WeatherForecast, WeatherLocationCandidate } from '@/types';

const labels: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Foggy',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Heavy drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  80: 'Rain showers',
  81: 'Rain showers',
  82: 'Heavy showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm',
  99: 'Thunderstorm',
};

type NumericSeries = Array<number | null>;

type ApiData = {
  current?: {
    time?: string;
    temperature_2m?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    relative_humidity_2m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: NumericSeries;
    relative_humidity_2m?: NumericSeries;
    precipitation_probability?: NumericSeries;
    precipitation?: NumericSeries;
    wind_speed_10m?: NumericSeries;
    weather_code?: NumericSeries;
    evapotranspiration?: NumericSeries;
    soil_temperature_0cm?: NumericSeries;
    soil_moisture_0_to_1cm?: NumericSeries;
    soil_moisture_1_to_3cm?: NumericSeries;
    soil_moisture_3_to_9cm?: NumericSeries;
  };
  daily?: {
    time?: string[];
    weather_code?: NumericSeries;
    temperature_2m_max?: NumericSeries;
    temperature_2m_min?: NumericSeries;
    sunrise?: string[];
    sunset?: string[];
    precipitation_sum?: NumericSeries;
    precipitation_probability_max?: NumericSeries;
    wind_speed_10m_max?: NumericSeries;
    et0_fao_evapotranspiration?: NumericSeries;
  };
};

type GeocodingResponse = {
  results?: Array<{
    name?: string;
    admin1?: string;
    admin2?: string;
    country?: string;
    country_code?: string;
    latitude?: number;
    longitude?: number;
  }>;
};

export class WeatherServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WeatherServiceError';
  }
}

export function isValidCoordinates(latitude: number, longitude: number): boolean {
  return Number.isFinite(latitude)
    && Number.isFinite(longitude)
    && latitude >= -90
    && latitude <= 90
    && longitude >= -180
    && longitude <= 180;
}

export async function fetchWeatherData(latitude: number, longitude: number): Promise<WeatherForecast> {
  if (!isValidCoordinates(latitude, longitude)) {
    throw new WeatherServiceError('A valid location is required to fetch weather.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7_000);

  try {
    const query = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      timezone: 'auto',
      forecast_days: '7',
      current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,et0_fao_evapotranspiration',
      hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m,weather_code,evapotranspiration,soil_temperature_0cm,soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm',
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, {
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new WeatherServiceError(`Weather provider returned HTTP ${response.status}.`);
    }

    let data: ApiData;
    try {
      data = await response.json() as ApiData;
    } catch {
      throw new WeatherServiceError('Weather provider returned an invalid response.');
    }
    const current = data.current;
    const dailyData = data.daily;
    const hourlyData = data.hourly;

    if (!current?.time || !dailyData?.time || dailyData.time.length < 7 || !hourlyData?.time?.length) {
      throw new WeatherServiceError('Weather provider returned incomplete forecast data.');
    }

    const currentCode = requiredNumber(current.weather_code, 'current weather code');
    const currentHourlyIndex = Math.max(
      0,
      hourlyData.time.findIndex((time) => time >= current.time!)
    );
    const hourly = hourlyData.time
      .map((time, index) => ({ time, index }))
      .filter(({ time }) => time >= current.time!)
      .slice(0, 8)
      .map(({ time, index }) => ({
        time: time.split('T')[1]?.slice(0, 5) || time,
        temp: Math.round(seriesValue(hourlyData.temperature_2m, index, 'hourly temperature')),
        precipitationProb: Math.round(seriesValue(hourlyData.precipitation_probability, index, 'hourly precipitation probability')),
        precipitation: roundOneDecimal(seriesValue(hourlyData.precipitation, index, 'hourly rainfall')),
        humidity: Math.round(seriesValue(hourlyData.relative_humidity_2m, index, 'hourly humidity')),
        windSpeed: Math.round(seriesValue(hourlyData.wind_speed_10m, index, 'hourly wind speed')),
        evapotranspiration: roundOneDecimal(seriesValue(hourlyData.evapotranspiration, index, 'hourly evapotranspiration')),
        soilTemperature: roundOneDecimal(seriesValue(hourlyData.soil_temperature_0cm, index, 'hourly soil temperature')),
        soilMoisture: roundTwoDecimals((
          seriesValue(hourlyData.soil_moisture_0_to_1cm, index, 'soil moisture 0-1 cm')
          + seriesValue(hourlyData.soil_moisture_1_to_3cm, index, 'soil moisture 1-3 cm')
          + seriesValue(hourlyData.soil_moisture_3_to_9cm, index, 'soil moisture 3-9 cm')
        ) / 3),
        conditionCode: Math.round(seriesValue(hourlyData.weather_code, index, 'hourly weather code')),
      }));

    if (hourly.length === 0) {
      throw new WeatherServiceError('Weather provider returned no upcoming hourly forecast.');
    }

    const daily = dailyData.time.slice(0, 7).map((date, index) => {
      const code = Math.round(seriesValue(dailyData.weather_code, index, 'daily weather code'));
      return {
        date,
        dayName: index === 0
          ? 'Today'
          : new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(new Date(`${date}T12:00:00`)),
        tempMax: Math.round(seriesValue(dailyData.temperature_2m_max, index, 'daily maximum temperature')),
        tempMin: Math.round(seriesValue(dailyData.temperature_2m_min, index, 'daily minimum temperature')),
        precipitationProb: Math.round(seriesValue(dailyData.precipitation_probability_max, index, 'daily precipitation probability')),
        precipitation: roundOneDecimal(seriesValue(dailyData.precipitation_sum, index, 'daily rainfall')),
        sunrise: requiredString(dailyData.sunrise?.[index], 'daily sunrise'),
        sunset: requiredString(dailyData.sunset?.[index], 'daily sunset'),
        windSpeed: Math.round(seriesValue(dailyData.wind_speed_10m_max, index, 'daily maximum wind speed')),
        evapotranspiration: roundOneDecimal(seriesValue(dailyData.et0_fao_evapotranspiration, index, 'daily evapotranspiration')),
        condition: labels[code] || 'Unknown conditions',
      };
    });

    const forecastWindow = daily.slice(0, 3);
    const rainSoon = forecastWindow.some((day) => day.precipitationProb >= 60);
    const heavyRainForecast = forecastWindow.some((day) => day.precipitation >= 20);
    const highTemperatureForecast = forecastWindow.some((day) => day.tempMax >= 35);
    const lowTemperatureForecast = forecastWindow.some((day) => day.tempMin <= 5);
    const currentCondition = labels[currentCode] || 'Unknown conditions';
    const adviceEn: string[] = [];
    const adviceHi: string[] = [];

    if (heavyRainForecast) {
      adviceEn.push('Rainfall may be heavy in the coming days; consider checking field drainage.');
      adviceHi.push('आने वाले दिनों में तेज बारिश हो सकती है; खेत की जल निकासी जांचने पर विचार करें।');
    }
    if (highTemperatureForecast) {
      adviceEn.push('High temperatures are forecast; monitor soil moisture and crop stress.');
      adviceHi.push('अधिक तापमान का अनुमान है; मिट्टी की नमी और फसल पर असर देखते रहें।');
    }
    if (lowTemperatureForecast) {
      adviceEn.push('Low temperatures are forecast; monitor sensitive crops and local advisories.');
      adviceHi.push('कम तापमान का अनुमान है; संवेदनशील फसलों और स्थानीय सलाह पर ध्यान दें।');
    }
    if (adviceEn.length === 0 && rainSoon) {
      adviceEn.push('Rain is possible soon; review the local forecast before spraying or field work.');
      adviceHi.push('जल्द बारिश संभव है; छिड़काव या खेत के काम से पहले स्थानीय पूर्वानुमान देखें।');
    }
    if (adviceEn.length === 0) {
      adviceEn.push('No major weather trigger was detected in this forecast; check local conditions and soil moisture before irrigation.');
      adviceHi.push('इस पूर्वानुमान में कोई प्रमुख मौसम संकेत नहीं मिला; सिंचाई से पहले स्थानीय स्थिति और मिट्टी की नमी जांचें।');
    }
    adviceEn.push('These are general weather prompts, not crop-specific guarantees.');
    adviceHi.push('ये सामान्य मौसम संकेत हैं, फसल-विशिष्ट गारंटी नहीं।');

    return {
      location: 'Selected location',
      fetchedAt: new Date().toISOString(),
      current: {
        temp: Math.round(requiredNumber(current.temperature_2m, 'current temperature')),
        humidity: Math.round(requiredNumber(current.relative_humidity_2m, 'current humidity')),
        windSpeed: Math.round(requiredNumber(current.wind_speed_10m, 'current wind speed')),
        rainfallMm: roundOneDecimal(requiredNumber(current.precipitation, 'current rainfall')),
        precipitationProbability: Math.round(seriesValue(
          hourlyData.precipitation_probability,
          currentHourlyIndex,
          'current precipitation probability'
        )),
        condition: currentCondition,
        conditionCode: currentCode,
        icon: rainSoon ? 'CloudRain' : 'Sun',
      },
      daily,
      hourly,
      farmingAdvice: {
        en: adviceEn.join(' '),
        hi: adviceHi.join(' '),
      },
    };
  } catch (error) {
    if (error instanceof WeatherServiceError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new WeatherServiceError('Weather provider request timed out.');
    }
    if (error instanceof TypeError) {
      throw new WeatherServiceError('Could not connect to the weather provider.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchWeatherLocations(queryText: string): Promise<WeatherLocationCandidate[]> {
  const query = queryText.trim();
  if (query.length < 2 || query.length > 100) {
    throw new WeatherServiceError('Enter a location with at least two characters.');
  }

  const params = new URLSearchParams({
    name: query,
    count: '5',
    language: 'en',
    format: 'json',
    countryCode: 'IN',
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7_000);

  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new WeatherServiceError(`Location search returned HTTP ${response.status}.`);
    }

    let data: GeocodingResponse;
    try {
      data = await response.json() as GeocodingResponse;
    } catch {
      throw new WeatherServiceError('Location provider returned an invalid response.');
    }
    return (data.results || [])
      .filter((result) => (
        result.country_code === 'IN'
        && typeof result.name === 'string'
        && typeof result.latitude === 'number'
        && typeof result.longitude === 'number'
        && isValidCoordinates(result.latitude, result.longitude)
      ))
      .map((result) => ({
        latitude: Number(result.latitude),
        longitude: Number(result.longitude),
        label: [result.name, result.admin2, result.admin1, result.country]
          .filter((part, index, all): part is string => Boolean(part) && all.indexOf(part) === index)
          .join(', '),
      }));
  } catch (error) {
    if (error instanceof WeatherServiceError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new WeatherServiceError('Location search timed out. Please try again.');
    }
    if (error instanceof TypeError) {
      throw new WeatherServiceError('Could not connect to the location provider.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function requiredNumber(value: number | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new WeatherServiceError(`Weather provider omitted ${field}.`);
  }
  return value;
}

function seriesValue(series: NumericSeries | undefined, index: number, field: string): number {
  const value = series?.[index];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new WeatherServiceError(`Weather provider omitted ${field}.`);
  }
  return value;
}

function requiredString(value: string | undefined, field: string): string {
  if (typeof value !== 'string') {
    throw new WeatherServiceError(`Weather provider omitted ${field}.`);
  }
  return value;
}

function roundOneDecimal(value: number): number {
  return Number(value.toFixed(1));
}

function roundTwoDecimals(value: number): number {
  return Number(value.toFixed(2));
}
