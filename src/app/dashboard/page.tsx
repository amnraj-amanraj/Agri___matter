'use client';

import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CloudSun,
  Droplets,
  FlaskConical,
  Leaf,
  MapPin,
  Plus,
  ShieldAlert,
  Sprout,
  UserRound,
  Wind,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useWeather } from '@/hooks/useWeather';
import { useFarmerDashboard } from '@/hooks/useFarmerDashboard';
import { saveSoilReport } from '@/lib/farmer-data';
import { CropStatus, Farm, FarmerCrop, LandUnit } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { WeatherLocationPicker } from '@/components/WeatherLocationPicker';

const cropStages: FarmerCrop['crop_stage'][] = ['Sowing', 'Vegetative', 'Flowering', 'Harvesting'];
const soilTypes: NonNullable<Farm['soil_type']>[] = ['Clay', 'Loam', 'Sandy', 'Black', 'Red', 'Alluvial'];
const cropStatuses: CropStatus[] = ['planned', 'growing', 'harvested', 'failed'];
const landUnits: LandUnit[] = ['acres', 'hectares'];

export default function DashboardPage() {
  const { user, farm: authFarm, activeCrop, authReady, updateFarm, setActiveCrop, deleteCrop } = useAuth();
  const { language, t } = useLanguage();
  const isHindi = language === 'hi';
  const userId = user?.uid || user?.id;
  const data = useFarmerDashboard(userId, authReady);
  const weatherState = useWeather();
  const { weather } = weatherState;

  const [activeForm, setActiveForm] = useState<'crop' | 'soil' | null>(null);
  const [editingCropId, setEditingCropId] = useState<string | null>(null);
  const [pendingDeleteCropId, setPendingDeleteCropId] = useState<string | null>(null);
  const [cropName, setCropName] = useState('');
  const [cropVariety, setCropVariety] = useState('');
  const [cropStage, setCropStage] = useState<FarmerCrop['crop_stage']>('Sowing');
  const [cropSowingDate, setCropSowingDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedHarvestDate, setExpectedHarvestDate] = useState('');
  const [fieldSize, setFieldSize] = useState('');
  const [fieldSizeUnit, setFieldSizeUnit] = useState<LandUnit>('acres');
  const [cropStatus, setCropStatus] = useState<CropStatus>('planned');
  const [landSize, setLandSize] = useState('');
  const [landUnit, setLandUnit] = useState<LandUnit>('acres');
  const [irrigationType, setIrrigationType] = useState<NonNullable<Farm['irrigation_type']> | ''>('');
  const [soilType, setSoilType] = useState<NonNullable<Farm['soil_type']> | ''>('');
  const [soilPh, setSoilPh] = useState('');
  const [soilValues, setSoilValues] = useState({ ph: '', nitrogen: '', phosphorus: '', potassium: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const latestSoilReport = data.soilReports[0];
  const profile = data.profile;
  const location = [profile?.village || user?.village, profile?.district || user?.district, profile?.state || user?.state].filter(Boolean).join(', ');
  const displayName = profile?.fullName || user?.full_name || user?.fullName || (isHindi ? 'किसान' : 'Farmer');
  const cropInFocus = data.crops.find((crop) => crop.id === activeCrop?.id) || data.crops[0] || null;

  function openForm(form: 'crop' | 'soil') {
    setActiveForm(form);
    setFormError(null);
    setFormSuccess(null);
    setEditingCropId(null);
    if (form === 'soil') {
      const currentFarm = data.farm || authFarm;
      setLandSize(currentFarm?.land_size?.toString() || '');
      setLandUnit(currentFarm?.land_unit || 'acres');
      setIrrigationType(currentFarm?.irrigation_type || '');
      setSoilType(currentFarm?.soil_type || '');
      setSoilPh(currentFarm?.soil_ph?.toString() || '');
    }
  }

  function openCropForm(crop?: FarmerCrop) {
    setActiveForm('crop');
    setEditingCropId(crop?.id || null);
    setCropName(crop?.crop_name || '');
    setCropVariety(crop?.crop_variety || '');
    setCropStage(crop?.crop_stage || 'Sowing');
    setCropSowingDate(crop?.sowing_date || new Date().toISOString().slice(0, 10));
    setExpectedHarvestDate(crop?.expected_harvest_date || '');
    setFieldSize(crop?.field_size?.toString() || '');
    setFieldSizeUnit(crop?.field_size_unit || data.farm?.land_unit || 'acres');
    setCropStatus(crop?.status || 'planned');
    setFormError(null);
    setFormSuccess(null);
  }

  async function handleAddCrop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedFieldSize = Number(fieldSize);
    if (!userId || !cropName.trim() || !Number.isFinite(parsedFieldSize) || parsedFieldSize <= 0) {
      setFormError(isHindi ? 'फसल का नाम और खेत का सही क्षेत्र दर्ज करें।' : 'Enter a crop name and a valid field size.');
      return;
    }
    if (expectedHarvestDate && expectedHarvestDate < cropSowingDate) {
      setFormError(isHindi ? 'कटाई की तारीख बुवाई की तारीख से पहले नहीं हो सकती।' : 'Expected harvest date cannot be before sowing date.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await setActiveCrop({
        id: editingCropId || createRecordId(),
        farm_id: 'current',
        crop_id: '',
        crop_name: cropName.trim(),
        crop_variety: cropVariety.trim(),
        crop_stage: cropStage,
        sowing_date: cropSowingDate,
        expected_harvest_date: expectedHarvestDate,
        field_size: parsedFieldSize,
        field_size_unit: fieldSizeUnit,
        status: cropStatus,
      }, editingCropId ? 'update' : 'add', !editingCropId || activeCrop?.id === editingCropId);
      setCropName('');
      setFormSuccess(isHindi
        ? (editingCropId ? 'फसल रिकॉर्ड अपडेट हो गया।' : 'फसल आपके खाते में सेव हो गई।')
        : (editingCropId ? 'Crop record updated.' : 'Crop added to your farmer account.'));
      setEditingCropId(null);
      setActiveForm(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this crop.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSoil(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedLandSize = Number(landSize);
    if (!userId || !soilType || !irrigationType || !landUnit || !Number.isFinite(parsedLandSize) || parsedLandSize <= 0) {
      setFormError(isHindi ? 'भूमि का क्षेत्र, इकाई, मिट्टी और सिंचाई का प्रकार भरें।' : 'Enter land size, unit, soil type, and irrigation type.');
      return;
    }
    const parsedSoilPh = soilPh.trim() ? Number(soilPh) : undefined;
    if (parsedSoilPh !== undefined && (!Number.isFinite(parsedSoilPh) || parsedSoilPh < 3 || parsedSoilPh > 11)) {
      setFormError(isHindi ? 'मिट्टी का pH 3 से 11 के बीच होना चाहिए।' : 'Soil pH must be between 3 and 11.');
      return;
    }

    const enteredValues = Object.values(soilValues);
    const hasAnyReportValue = enteredValues.some((value) => value.trim() !== '');
    const hasAllReportValues = enteredValues.every((value) => value.trim() !== '');
    if (hasAnyReportValue && !hasAllReportValues) {
      setFormError(isHindi ? 'मिट्टी रिपोर्ट के सभी pH और NPK मान भरें।' : 'Enter pH and all NPK values, or leave all four blank.');
      return;
    }

    const reportValues = enteredValues.map(Number);
    if (hasAllReportValues && (
      reportValues.some((value) => !Number.isFinite(value) || value < 0)
      || reportValues[0] < 3
      || reportValues[0] > 11
    )) {
      setFormError(isHindi ? 'मिट्टी रिपोर्ट के मान जांचें और फिर प्रयास करें।' : 'Check the soil test values and try again.');
      return;
    }

    setSaving(true);
    setFormError(null);
    setFormSuccess(null);
    try {
      await updateFarm({
        land_size: parsedLandSize,
        land_unit: landUnit,
        irrigation_type: irrigationType,
        soil_type: soilType,
        ...(parsedSoilPh === undefined ? {} : { soil_ph: parsedSoilPh }),
      });
      if (hasAllReportValues) {
        await saveSoilReport(userId, {
          ph: reportValues[0],
          nitrogen: reportValues[1],
          phosphorus: reportValues[2],
          potassium: reportValues[3],
          report_date: new Date().toISOString().slice(0, 10),
        });
      }
      setSoilValues({ ph: '', nitrogen: '', phosphorus: '', potassium: '' });
      setFormSuccess(isHindi ? 'मिट्टी की जानकारी सेव हो गई।' : 'Soil information saved to your farmer account.');
      setActiveForm(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save soil information.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCrop(crop: FarmerCrop) {
    if (!userId) return;
    setSaving(true);
    setFormError(null);
    try {
      await deleteCrop(crop.id, crop.crop_name);
      setPendingDeleteCropId(null);
      setFormSuccess(isHindi ? 'फसल रिकॉर्ड हटा दिया गया।' : 'Crop record deleted.');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not delete this crop.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 py-2">
      <section className="relative isolate flex flex-col items-start justify-between gap-5 overflow-hidden rounded-3xl border border-emerald-800 bg-gradient-to-br from-agri-green-900 via-agri-green-800 to-teal-900 p-6 text-white shadow-lg shadow-emerald-950/10 sm:p-8 md:flex-row md:items-center">
        <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-20 h-56 w-56 rounded-full border-[28px] border-white/[0.06]" />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-bold text-emerald-100">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{location || (isHindi ? 'स्थान नहीं जोड़ा गया' : 'Location not added')}</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
            {isHindi ? `नमस्ते, ${displayName} जी` : `Namaste, ${displayName}`}
          </h1>
          <p className="max-w-xl text-sm font-medium leading-relaxed text-emerald-100/85">
            {isHindi ? 'आपकी खेती की जानकारी और आज के निर्णय एक जगह।' : 'Your farm records and today’s decisions, together in one place.'}
          </p>
        </div>
        <Link href="/ai-assistant" className="relative z-10 w-full sm:w-auto">
          <Button variant="amber" className="w-full font-extrabold shadow-md sm:w-auto">
            {t.common.askQuestion}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
      </section>

      {data.error && (
        <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-900">
          {data.error}
        </div>
      )}
      {formError && (
        <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-900">
          {formError}
        </div>
      )}
      {formSuccess && (
        <div role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
          {formSuccess}
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label={isHindi ? 'खेत का सारांश' : 'Farm summary'}>
        <SummaryCard
          icon={<Sprout className="h-5 w-5" aria-hidden="true" />}
          label={isHindi ? 'पंजीकृत फसलें' : 'Registered crops'}
          value={data.loading ? '…' : String(data.crops.length)}
          detail={isHindi ? 'आपके खेत की फसलें' : 'Crops in your records'}
        />
        <SummaryCard
          icon={<Leaf className="h-5 w-5" aria-hidden="true" />}
          label={isHindi ? 'कुल भूमि' : 'Land area'}
          value={data.farm?.land_size != null ? `${data.farm.land_size} ${data.farm.land_unit || 'acres'}` : '—'}
          detail={data.farm?.land_size != null ? (isHindi ? 'कुल पंजीकृत भूमि' : 'Registered farm area') : (isHindi ? 'अभी दर्ज नहीं' : 'Not added yet')}
        />
        <SummaryCard
          icon={<FlaskConical className="h-5 w-5" aria-hidden="true" />}
          label={isHindi ? 'मिट्टी का प्रकार' : 'Soil type'}
          value={data.farm?.soil_type || '—'}
          detail={latestSoilReport ? (isHindi ? 'लैब रिपोर्ट उपलब्ध' : 'Soil test available') : (isHindi ? 'रिपोर्ट नहीं जोड़ी गई' : 'No test report added')}
        />
        <SummaryCard
          icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
          label={isHindi ? 'हाल की फसल जांच' : 'Recent crop checks'}
          value={data.loading ? '…' : String(data.diseaseChecks.length)}
          detail={isHindi ? 'लक्षण जांच रिकॉर्ड' : 'Symptom check records'}
        />
      </section>

      <Card className="border-sky-200 bg-gradient-to-br from-white via-sky-50/70 to-emerald-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30">
        <div className="mb-4 flex flex-col items-start justify-between gap-3 border-b border-sky-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-sm">
              <CloudSun className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-black text-agri-green-900">{isHindi ? 'मौजूदा मौसम' : 'Current weather'}</h2>
              <p className="text-xs font-semibold text-slate-500">{weatherState.location?.label || weather?.location || location || (isHindi ? 'स्थान चुनें' : 'Choose a location')}</p>
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-agri-green-900">{weather ? `${weather.current.temp}°C` : '—'}</span>
            <span className="text-xs font-bold text-slate-600">
              {weather?.current.condition || (weatherState.loading ? (isHindi ? 'मौसम लोड हो रहा है…' : 'Loading weather…') : (isHindi ? 'डेटा उपलब्ध नहीं' : 'Weather unavailable'))}
            </span>
          </div>
        </div>
        {weather ? (
          <div className="grid grid-cols-2 gap-3 py-1 sm:grid-cols-4">
            <WeatherMetric icon={<Droplets className="h-4 w-4" />} label={isHindi ? 'नमी' : 'Humidity'} value={`${weather.current.humidity}%`} />
            <WeatherMetric icon={<Wind className="h-4 w-4" />} label={isHindi ? 'हवा' : 'Wind'} value={`${weather.current.windSpeed} km/h`} />
            <WeatherMetric icon={<Droplets className="h-4 w-4" />} label={isHindi ? 'बारिश' : 'Rainfall'} value={`${weather.current.rainfallMm} mm`} />
            <WeatherMetric icon={<CloudSun className="h-4 w-4" />} label={isHindi ? 'बारिश की संभावना' : 'Rain chance'} value={`${weather.current.precipitationProbability}%`} />
          </div>
        ) : (
          <p role="status" className="py-3 text-sm text-slate-600">
            {weatherState.error || (weatherState.loading
              ? (isHindi ? 'मौसम जानकारी लोड हो रही है।' : 'Weather information is loading.')
              : (isHindi ? 'मौसम देखने के लिए स्थान चुनें।' : 'Select a location to view weather information.'))}
          </p>
        )}
        {weather && <p className="mt-3 text-sm font-semibold text-amber-900">{weather.farmingAdvice[language]}</p>}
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
          profileLocation={location}
          onSelectLocation={weatherState.selectLocation}
          onRequestCurrentLocation={weatherState.requestCurrentLocation}
          onSearchLocations={weatherState.searchLocations}
          onRefresh={weatherState.refresh}
          onClearError={weatherState.clearError}
        />
        <Link href="/weather" className="mt-4 inline-flex items-center gap-1 text-xs font-black text-sky-800 hover:text-sky-950">
          {isHindi ? 'पूरा मौसम पूर्वानुमान' : 'Open full weather forecast'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Card>

      <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sprout className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              <h2 className="text-lg font-black text-agri-green-900">{isHindi ? 'फसल प्रबंधन' : 'Crop management'}</h2>
            </div>
            <Button type="button" size="sm" onClick={() => openCropForm()}>
              <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
              {isHindi ? 'नई फसल' : 'Add New Crop'}
            </Button>
          </div>
          {data.loading ? (
            <LoadingState message={isHindi ? 'आपकी फसलें लोड हो रही हैं…' : 'Loading your crops…'} />
          ) : data.crops.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.crops.map((crop) => (
                <article key={crop.id} className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-black text-agri-green-900">{crop.crop_name}</h3>
                      {crop.crop_variety && <p className="mt-0.5 truncate text-xs font-semibold text-slate-600">{crop.crop_variety}</p>}
                      <p className="mt-1 text-xs font-semibold text-slate-600">
                        {isHindi ? 'बुवाई' : 'Sown'}: {formatDate(crop.sowing_date, language)}
                      </p>
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <DataValue label={isHindi ? 'स्थिति' : 'Status'} value={crop.status ? statusLabel(crop.status, isHindi) : crop.crop_stage} />
                    <DataValue label={isHindi ? 'क्षेत्र' : 'Field size'} value={crop.field_size != null ? `${crop.field_size} ${crop.field_size_unit || 'acres'}` : '—'} />
                    <DataValue label={isHindi ? 'चरण' : 'Growth stage'} value={crop.crop_stage} />
                    <DataValue label={isHindi ? 'कटाई की तारीख' : 'Expected harvest'} value={crop.expected_harvest_date ? formatDate(crop.expected_harvest_date, language) : '—'} />
                  </dl>
                  {cropInFocus?.id === crop.id && (
                    <p className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {isHindi ? 'वर्तमान फसल' : 'Current crop'}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-emerald-100 pt-3 dark:border-slate-700">
                    <button type="button" onClick={() => openCropForm(crop)} className="rounded-lg px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:text-emerald-300 dark:hover:bg-slate-700">
                      {isHindi ? 'संपादित करें' : 'Edit'}
                    </button>
                    {pendingDeleteCropId === crop.id ? (
                      <>
                        <span className="text-xs font-semibold text-red-700">{isHindi ? 'हटाएं?' : 'Delete this crop?'}</span>
                        <button type="button" disabled={saving} onClick={() => { void handleDeleteCrop(crop); }} className="rounded-lg px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
                          {isHindi ? 'हां, हटाएं' : 'Confirm delete'}
                        </button>
                        <button type="button" onClick={() => setPendingDeleteCropId(null)} className="rounded-lg px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
                          {isHindi ? 'रद्द करें' : 'Cancel'}
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setPendingDeleteCropId(crop.id)} className="rounded-lg px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 dark:text-red-300 dark:hover:bg-red-950/40">
                        {isHindi ? 'हटाएं' : 'Delete'}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title={isHindi ? 'अभी कोई फसल दर्ज नहीं है' : 'No crops registered yet'}
              detail={isHindi ? 'अपनी फसल जोड़ें ताकि यहां उसका चरण और बुवाई की तारीख दिखे।' : 'Add a crop to see its growth stage and sowing date here.'}
            />
          )}
          {cropInFocus && (
            <Link href="/fertilizer-guide" className="inline-flex items-center gap-1 text-xs font-black text-emerald-800 hover:text-emerald-950">
              {isHindi ? `${cropInFocus.crop_name} के लिए खाद मार्गदर्शिका` : `Fertilizer guide for ${cropInFocus.crop_name}`}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-amber-700" aria-hidden="true" />
              <h2 className="text-lg font-black text-agri-green-900">{isHindi ? 'मिट्टी की जानकारी' : 'Soil information'}</h2>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => openForm('soil')}>
              {isHindi ? 'अपडेट करें' : 'Update'}
            </Button>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <DataValue label={isHindi ? 'भूमि' : 'Land'} value={data.farm?.land_size != null ? `${data.farm.land_size} ${data.farm.land_unit || 'acres'}` : '—'} />
            <DataValue label={isHindi ? 'मिट्टी का प्रकार' : 'Soil type'} value={data.farm?.soil_type || '—'} />
            <DataValue label={isHindi ? 'मिट्टी pH' : 'Soil pH'} value={data.farm?.soil_ph != null ? String(data.farm.soil_ph) : '—'} />
            <DataValue label={isHindi ? 'सिंचाई' : 'Irrigation'} value={data.farm?.irrigation_type || '—'} />
          </dl>
          {latestSoilReport ? (
            <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4 dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-amber-950 dark:text-amber-200">{isHindi ? 'नवीनतम जांच रिपोर्ट' : 'Latest soil test'}</h3>
                <span className="text-[10px] font-semibold text-slate-500">{formatDate(latestSoilReport.report_date, language)}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <DataValue label="pH" value={String(latestSoilReport.ph)} />
                <DataValue label="N (kg/ha)" value={String(latestSoilReport.nitrogen)} />
                <DataValue label="P (kg/ha)" value={String(latestSoilReport.phosphorus)} />
                <DataValue label="K (kg/ha)" value={String(latestSoilReport.potassium)} />
              </div>
            </div>
          ) : (
            <EmptyState
              title={isHindi ? 'मिट्टी जांच रिपोर्ट नहीं है' : 'No soil test report yet'}
              detail={isHindi ? 'यदि आपके पास लैब रिपोर्ट है तो उसके मान दर्ज करें।' : 'Add values from your lab report to see pH and NPK information here.'}
            />
          )}
          <Link href="/soil-health" className="inline-flex items-center gap-1 text-xs font-black text-emerald-800 hover:text-emerald-950">
            {isHindi ? 'मिट्टी स्वास्थ्य मार्गदर्शिका' : 'Open soil health guide'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </section>

      {activeForm && (
        <Card className="border-emerald-300 shadow-md">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-black text-agri-green-900">
              {activeForm === 'crop'
                ? (isHindi ? 'नई फसल जोड़ें' : 'Add a crop')
                : (isHindi ? 'मिट्टी की जानकारी अपडेट करें' : 'Update soil information')}
            </h2>
            <button type="button" onClick={() => setActiveForm(null)} className="rounded-lg px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
              {isHindi ? 'बंद करें' : 'Close'}
            </button>
          </div>
          {activeForm === 'crop' ? (
            <form onSubmit={handleAddCrop} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dashboard-crop-name" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'फसल का नाम' : 'Crop name'}</label>
                <input id="dashboard-crop-name" value={cropName} onChange={(event) => setCropName(event.target.value)} required maxLength={60} className="w-full px-3 py-2" />
              </div>
              <div>
                <label htmlFor="dashboard-crop-variety" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'किस्म' : 'Variety'}</label>
                <input id="dashboard-crop-variety" value={cropVariety} onChange={(event) => setCropVariety(event.target.value)} maxLength={60} className="w-full px-3 py-2" />
              </div>
              <div>
                <label htmlFor="dashboard-crop-stage" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'फसल का चरण' : 'Growth stage'}</label>
                <select id="dashboard-crop-stage" value={cropStage} onChange={(event) => setCropStage(event.target.value as FarmerCrop['crop_stage'])} className="w-full px-3 py-2">
                  {cropStages.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="dashboard-crop-status" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'फसल की स्थिति' : 'Crop status'}</label>
                <select id="dashboard-crop-status" value={cropStatus} onChange={(event) => setCropStatus(event.target.value as CropStatus)} className="w-full px-3 py-2">
                  {cropStatuses.map((status) => <option key={status} value={status}>{statusLabel(status, isHindi)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="dashboard-crop-date" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'बुवाई की तारीख' : 'Sowing date'}</label>
                <input id="dashboard-crop-date" type="date" value={cropSowingDate} onChange={(event) => setCropSowingDate(event.target.value)} required className="w-full px-3 py-2" />
              </div>
              <div>
                <label htmlFor="dashboard-harvest-date" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'अनुमानित कटाई' : 'Expected harvest date'}</label>
                <input id="dashboard-harvest-date" type="date" min={cropSowingDate} value={expectedHarvestDate} onChange={(event) => setExpectedHarvestDate(event.target.value)} className="w-full px-3 py-2" />
              </div>
              <div>
                <label htmlFor="dashboard-field-size" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'खेत का क्षेत्र' : 'Field size'}</label>
                <input id="dashboard-field-size" type="number" min="0.01" step="0.01" value={fieldSize} onChange={(event) => setFieldSize(event.target.value)} required className="w-full px-3 py-2" />
              </div>
              <div>
                <label htmlFor="dashboard-field-unit" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'क्षेत्र की इकाई' : 'Field size unit'}</label>
                <select id="dashboard-field-unit" value={fieldSizeUnit} onChange={(event) => setFieldSizeUnit(event.target.value as LandUnit)} className="w-full px-3 py-2">
                  {landUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={saving} fullWidth>
                  {saving
                    ? (isHindi ? 'सेव हो रहा है…' : 'Saving…')
                    : isHindi
                      ? (editingCropId ? 'फसल अपडेट करें' : 'फसल सेव करें')
                      : (editingCropId ? 'Update crop' : 'Save crop')}
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSaveSoil} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="dashboard-land-size" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'भूमि का आकार' : 'Land size'}</label>
                  <input id="dashboard-land-size" type="number" min="0.01" step="0.01" value={landSize} onChange={(event) => setLandSize(event.target.value)} required className="w-full px-3 py-2" />
                </div>
                <div>
                  <label htmlFor="dashboard-land-unit" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'भूमि की इकाई' : 'Land unit'}</label>
                  <select id="dashboard-land-unit" value={landUnit} onChange={(event) => setLandUnit(event.target.value as LandUnit)} required className="w-full px-3 py-2">
                    {landUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="dashboard-irrigation" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'सिंचाई का प्रकार' : 'Irrigation type'}</label>
                  <select id="dashboard-irrigation" value={irrigationType} onChange={(event) => setIrrigationType(event.target.value as NonNullable<Farm['irrigation_type']> | '')} required className="w-full px-3 py-2">
                    <option value="" disabled>{isHindi ? 'सिंचाई चुनें' : 'Select irrigation'}</option>
                    <option value="Rainfed">Rainfed</option>
                    <option value="Borewell">Borewell</option>
                    <option value="Canal">Canal</option>
                    <option value="Drip">Drip</option>
                    <option value="Sprinkler">Sprinkler</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="dashboard-soil-type" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'मिट्टी का प्रकार' : 'Soil type'}</label>
                  <select id="dashboard-soil-type" value={soilType} onChange={(event) => setSoilType(event.target.value as NonNullable<Farm['soil_type']> | '')} required className="w-full px-3 py-2">
                    <option value="" disabled>{isHindi ? 'मिट्टी चुनें' : 'Select soil type'}</option>
                    {soilTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="dashboard-soil-ph" className="mb-1 block text-xs font-bold text-slate-700">{isHindi ? 'मिट्टी pH (वैकल्पिक)' : 'Soil pH (optional)'}</label>
                  <input id="dashboard-soil-ph" type="number" min="3" max="11" step="0.1" value={soilPh} onChange={(event) => setSoilPh(event.target.value)} className="w-full px-3 py-2" />
                </div>
              </div>
              <fieldset className="space-y-3">
                <legend className="text-sm font-extrabold text-agri-green-900">{isHindi ? 'वैकल्पिक: लैब रिपोर्ट के pH और NPK मान' : 'Optional: pH and NPK from a soil test'}</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(['ph', 'nitrogen', 'phosphorus', 'potassium'] as const).map((field) => (
                    <div key={field}>
                      <label htmlFor={`soil-${field}`} className="mb-1 block text-xs font-bold text-slate-700">{field === 'ph' ? 'pH' : field.charAt(0).toUpperCase() + field.slice(1)}</label>
                      <input
                        id={`soil-${field}`}
                        type="number"
                        min={field === 'ph' ? 3 : 0}
                        max={field === 'ph' ? 11 : undefined}
                        step={field === 'ph' ? '0.1' : '1'}
                        value={soilValues[field]}
                        onChange={(event) => setSoilValues((current) => ({ ...current, [field]: event.target.value }))}
                        className="w-full px-3 py-2"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500">{isHindi ? 'pH/NPK मान केवल अपनी जांच रिपोर्ट से भरें।' : 'Only enter pH/NPK values shown on your soil test report.'}</p>
              </fieldset>
              <Button type="submit" disabled={saving}>
                {saving ? (isHindi ? 'सेव हो रहा है…' : 'Saving…') : (isHindi ? 'जानकारी सेव करें' : 'Save soil information')}
              </Button>
            </form>
          )}
        </Card>
      )}

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-indigo-700" aria-hidden="true" />
            <h2 className="text-lg font-black text-agri-green-900">{isHindi ? 'हाल की कृषि गतिविधियां' : 'Recent farm activities'}</h2>
          </div>
          {data.loading ? (
            <LoadingState message={isHindi ? 'गतिविधियां लोड हो रही हैं…' : 'Loading your activities…'} />
          ) : data.activities.length ? (
            <ol className="space-y-3">
              {data.activities.map((activity) => (
                <li key={activity.id} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{activity.title}</p>
                    {activity.detail && <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{activity.detail}</p>}
                  </div>
                  <time className="shrink-0 text-[10px] font-semibold text-slate-500">{activity.createdAt ? formatDate(activity.createdAt, language) : '—'}</time>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              title={isHindi ? 'अभी कोई गतिविधि दर्ज नहीं है' : 'No activities recorded yet'}
              detail={isHindi ? 'फसल, मिट्टी या खेत की जानकारी अपडेट करने पर गतिविधियां यहां दिखेंगी।' : 'Crop, soil, and farm updates will appear here as you record them.'}
            />
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-700" aria-hidden="true" />
            <h2 className="text-lg font-black text-agri-green-900">{isHindi ? 'फसल रोग जांच इतिहास' : 'Crop health check history'}</h2>
          </div>
          <p className="text-xs text-slate-500">
            {isHindi ? 'ये किसान द्वारा दर्ज लक्षण जांच हैं, पुष्टि किए गए रोग निदान नहीं।' : 'These are farmer-reported symptom checks, not confirmed disease diagnoses.'}
          </p>
          {data.loading ? (
            <LoadingState message={isHindi ? 'जांच इतिहास लोड हो रहा है…' : 'Loading your check history…'} />
          ) : data.diseaseChecks.length ? (
            <ol className="space-y-3">
              {data.diseaseChecks.map((check) => (
                <li key={check.id} className="rounded-xl border border-rose-100 bg-rose-50/50 p-3 dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{check.cropName}</h3>
                    <time className="text-[10px] font-semibold text-slate-500">{check.createdAt ? formatDate(check.createdAt, language) : '—'}</time>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{check.symptoms.join(', ')}</p>
                  <p className="mt-2 text-xs font-semibold text-rose-900 dark:text-rose-200">{check.nextStep}</p>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              title={isHindi ? 'अभी कोई फसल जांच सेव नहीं है' : 'No crop checks saved yet'}
              detail={isHindi ? 'फसल के लक्षण देखने पर जांच दर्ज करें; इतिहास यहां मिलेगा।' : 'Record a symptom check from Crop Doctor to see it here.'}
            />
          )}
          <Link href="/crop-doctor" className="inline-flex items-center gap-1 text-xs font-black text-rose-800 hover:text-rose-950">
            {isHindi ? 'फसल की जांच करें' : 'Check crop symptoms'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <UserRound className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          <h2 className="text-lg font-black text-agri-green-900">{isHindi ? 'किसान प्रोफाइल' : 'Farmer profile'}</h2>
        </div>
        <Card className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DataValue label={isHindi ? 'नाम' : 'Name'} value={displayName} />
          <DataValue label={isHindi ? 'ईमेल' : 'Email'} value={profile?.email || user?.email || '—'} />
          <DataValue label={isHindi ? 'मोबाइल' : 'Mobile'} value={profile?.mobileNumber || user?.mobileNumber || user?.phone || '—'} />
          <DataValue label={isHindi ? 'पता' : 'Address'} value={profile?.address || user?.address || '—'} />
          <DataValue label={isHindi ? 'गांव' : 'Village'} value={profile?.village || user?.village || '—'} />
          <DataValue label={isHindi ? 'जिला' : 'District'} value={profile?.district || user?.district || '—'} />
          <DataValue label={isHindi ? 'राज्य' : 'State'} value={profile?.state || user?.state || '—'} />
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-black text-agri-green-900">{isHindi ? 'त्वरित कार्रवाई' : 'Quick actions'}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <ActionButton icon={<Plus />} label={isHindi ? 'नई फसल जोड़ें' : 'Add New Crop'} onClick={() => openCropForm()} />
          <ActionButton icon={<FlaskConical />} label={isHindi ? 'मिट्टी जानकारी अपडेट करें' : 'Update Soil Information'} onClick={() => openForm('soil')} />
          <ActionLink href="/weather" icon={<CloudSun />} label={isHindi ? 'मौसम देखें' : 'Check Weather'} />
          <ActionLink href="/crop-doctor" icon={<ShieldAlert />} label={isHindi ? 'फसल रोग जांचें' : 'Detect Crop Disease'} />
          <ActionLink href="/profile" icon={<UserRound />} label={isHindi ? 'मेरी प्रोफाइल' : 'View My Profile'} />
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail: string }) {
  return (
    <Card className="min-w-0 border-emerald-100 p-4">
      <div className="mb-3 flex items-center gap-2 text-emerald-700">{icon}<span className="truncate text-xs font-bold text-slate-600">{label}</span></div>
      <p className="truncate text-xl font-black text-agri-green-900">{value}</p>
      <p className="mt-1 truncate text-[10px] font-semibold text-slate-500">{detail}</p>
    </Card>
  );
}

function WeatherMetric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-sky-100 bg-white p-3 text-center dark:border-slate-700 dark:bg-slate-800">
      <span className="mx-auto mb-1 flex justify-center text-sky-700">{icon}</span>
      <span className="block text-[10px] font-semibold text-slate-500">{label}</span>
      <span className="text-sm font-extrabold text-agri-green-900">{value}</span>
    </div>
  );
}

function DataValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
      <dt className="truncate text-[10px] font-semibold text-slate-500">{label}</dt>
      <dd className="mt-1 truncate text-sm font-extrabold text-agri-green-900">{value}</dd>
    </div>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60">
      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  );
}

function LoadingState({ message }: { message: string }) {
  return <p role="status" className="animate-pulse rounded-xl bg-slate-50 p-4 text-sm font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-300">{message}</p>;
}

function ActionButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-white p-3 text-center text-xs font-extrabold text-agri-green-900 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-200">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function ActionLink({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <Link href={href} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-white p-3 text-center text-xs font-extrabold text-agri-green-900 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agri-green-600 dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-200">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

function createRecordId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function statusLabel(status: CropStatus, isHindi: boolean): string {
  if (!isHindi) return status.charAt(0).toUpperCase() + status.slice(1);
  const labels: Record<CropStatus, string> = {
    planned: 'योजनाबद्ध',
    growing: 'बढ़ रही है',
    harvested: 'कटाई पूरी',
    failed: 'नष्ट',
  };
  return labels[status];
}

function formatDate(value: string | Date, language: string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
