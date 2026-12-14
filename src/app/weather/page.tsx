'use client';

import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { useWeather } from '@/hooks/useWeather';
import { WeatherLocationPicker } from '@/components/WeatherLocationPicker';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { CloudSun, Droplets, Wind, Thermometer, Calendar } from 'lucide-react';

export default function WeatherPage() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const weatherState = useWeather();
  const { weather } = weatherState;
  const profileLocation = [user?.village, user?.district, user?.state].filter(Boolean).join(', ');

  return (
    <div className="space-y-6 py-2">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-agri-green-900">
          {t.weatherPage.title}
        </h1>
        <p className="text-xs font-semibold text-gray-600">
          {weatherState.location?.label || weather?.location || profileLocation || 'Select a location'} • Open-Meteo Forecast
        </p>
      </div>

      <WeatherLocationPicker
        location={weatherState.location}
        weather={weather}
        freshness={weatherState.freshness}
        loading={weatherState.loading}
        searching={weatherState.searching}
        candidates={weatherState.locationCandidates}
        error={weatherState.error}
        locationSaveStatus={weatherState.locationSaveStatus}
        locationSaveError={weatherState.locationSaveError}
        profileLocation={profileLocation}
        onSelectLocation={weatherState.selectLocation}
        onRequestCurrentLocation={weatherState.requestCurrentLocation}
        onSearchLocations={weatherState.searchLocations}
        onRefresh={weatherState.refresh}
        onClearError={weatherState.clearError}
      />

      {!weather && !weatherState.error && (
        <Alert type="info" title="Weather forecast">
          {weatherState.loading
            ? 'Loading weather data for the selected location...'
            : 'Choose your current location or search for a village, town, or district.'}
        </Alert>
      )}

      {/* Primary Farming Advisory Alert */}
      {weather && (
        <Alert type="warning" title={t.weatherPage.farmingActionTitle}>
          <p className="text-sm font-extrabold text-amber-950">
            {weather.farmingAdvice[language]}
          </p>
        </Alert>
      )}

      {/* Current Conditions Card */}
      {weather && (
        <Card className="bg-gradient-to-r from-sky-600 to-agri-green-800 text-white p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-3xl bg-white/20 backdrop-blur flex items-center justify-center text-white">
              <CloudSun className="w-10 h-10" />
            </div>
            <div>
              <span className="text-4xl font-black">{weather.current.temp}°C</span>
              <p className="text-sm font-bold text-sky-100">{weather.current.condition}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/10 backdrop-blur p-3 rounded-2xl border border-white/20 text-center w-full sm:w-auto">
            <div>
              <Droplets className="w-4 h-4 text-sky-200 mx-auto" />
              <span className="text-[10px] text-sky-100 block">{t.weatherPage.humidity}</span>
              <span className="text-xs font-black">{weather.current.humidity}%</span>
            </div>
            <div>
              <Wind className="w-4 h-4 text-sky-200 mx-auto" />
              <span className="text-[10px] text-sky-100 block">{t.weatherPage.wind}</span>
              <span className="text-xs font-black">{weather.current.windSpeed} km/h</span>
            </div>
            <div>
              <Droplets className="w-4 h-4 text-sky-200 mx-auto" />
              <span className="text-[10px] text-sky-100 block">Rainfall</span>
              <span className="text-xs font-black">{weather.current.rainfallMm} mm</span>
            </div>
            <div>
              <CloudSun className="w-4 h-4 text-sky-200 mx-auto" />
              <span className="text-[10px] text-sky-100 block">{t.weatherPage.rainProb}</span>
              <span className="text-xs font-black">{weather.current.precipitationProbability}%</span>
            </div>
          </div>

        </div>
        </Card>
      )}

      {/* Field conditions from the live hourly forecast */}
      {weather?.hourly[0] && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="p-3 border-sky-100">
            <p className="text-[10px] font-bold uppercase text-gray-500">Rainfall</p>
            <p className="text-lg font-black text-sky-700">{weather.hourly[0].precipitation} mm</p>
            <p className="text-[10px] text-gray-500">at {weather.hourly[0].time}</p>
          </Card>
          <Card className="p-3 border-emerald-100">
            <p className="text-[10px] font-bold uppercase text-gray-500">Soil moisture</p>
            <p className="text-lg font-black text-agri-green-800">{Math.round(weather.hourly[0].soilMoisture * 100)}%</p>
            <p className="text-[10px] text-gray-500">top 0-9 cm average</p>
          </Card>
          <Card className="p-3 border-amber-100">
            <p className="text-[10px] font-bold uppercase text-gray-500">Soil temperature</p>
            <p className="text-lg font-black text-amber-700">{weather.hourly[0].soilTemperature}°C</p>
            <p className="text-[10px] text-gray-500">surface soil</p>
          </Card>
          <Card className="p-3 border-orange-100">
            <p className="text-[10px] font-bold uppercase text-gray-500">Evapotranspiration</p>
            <p className="text-lg font-black text-orange-700">{weather.hourly[0].evapotranspiration} mm</p>
            <p className="text-[10px] text-gray-500">at {weather.hourly[0].time}</p>
          </Card>
        </div>
      )}

      {/* Hourly Forecast */}
      {weather && (
        <section className="space-y-3">
        <h3 className="text-base font-extrabold text-agri-green-900 flex items-center space-x-2">
          <Thermometer className="w-5 h-5 text-agri-green-700" />
          <span>{t.weatherPage.hourlyTitle}</span>
        </h3>

        <div className="flex space-x-3 overflow-x-auto pb-2 scrollbar-thin">
          {weather.hourly.map((h, i) => (
            <Card key={i} className="flex-shrink-0 w-24 text-center p-3 border-sky-100 space-y-1">
              <span className="text-xs font-bold text-gray-500 block">{h.time}</span>
              <CloudSun className="w-5 h-5 text-sky-500 mx-auto" />
              <span className="text-sm font-black text-agri-green-900 block">{h.temp}°C</span>
              <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded-full inline-block">
                {h.precipitationProb}% rain
              </span>
            </Card>
          ))}
        </div>
        </section>
      )}

      {/* 7-Day Daily Forecast Table */}
      {weather && (
        <section className="space-y-3">
        <h3 className="text-base font-extrabold text-agri-green-900 flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-agri-green-700" />
          <span>{t.dashboard.forecast7Days}</span>
        </h3>

        <div className="space-y-2">
          {weather.daily.map((d, idx) => (
            <Card key={idx} className="flex items-center justify-between p-3 border-emerald-100">
              <div className="w-24">
                <span className="text-sm font-black text-agri-green-900 block">{d.dayName}</span>
                <span className="text-[10px] text-gray-400 font-semibold">{d.date}</span>
              </div>

              <div className="flex items-center space-x-2">
                <CloudSun className="w-5 h-5 text-sky-600" />
                <span className="text-xs font-bold text-gray-700 hidden sm:inline">{d.condition}</span>
              </div>

              <div className="text-right">
                <span className="text-xs font-extrabold text-agri-green-900">
                  {d.tempMax}°C <span className="text-gray-400 font-medium">/ {d.tempMin}°C</span>
                </span>
                <p className="text-[10px] font-bold text-sky-700">Rain: {d.precipitationProb}%</p>
                <p className="text-[10px] text-gray-500">{d.precipitation} mm · {d.windSpeed} km/h</p>
              </div>
              <div className="hidden md:block text-right text-[10px] text-gray-500">
                <p>Sunrise {d.sunrise ? new Date(d.sunrise).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--'}</p>
                <p>Sunset {d.sunset ? new Date(d.sunset).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--'}</p>
              </div>
            </Card>
          ))}
        </div>
        </section>
      )}

    </div>
  );
}
