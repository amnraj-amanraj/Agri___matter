'use client';

import React, { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { User, Phone, MapPin, Droplets, Layers, LogOut, CheckCircle2, Languages } from 'lucide-react';

export default function ProfilePage() {
  const { t, language, setLanguage } = useLanguage();
  const { user, farm, activeCrop, logout, updateProfile, updateFarm } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [state, setState] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [village, setVillage] = useState(user?.village || '');
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setStatusError('Enter your full name.');
      return;
    }
    if (!/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
      setStatusError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setIsSaving(true);
    setStatusError(null);
    try {
      await updateProfile({ full_name: fullName, phone, address, state, district, village });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : 'Could not save your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Could not sign out. Please try again.');
    }
  };

  const handleLanguageChange = async (nextLanguage: 'en' | 'hi') => {
    setLanguage(nextLanguage);
    try {
      await updateProfile({ language: nextLanguage });
      setStatusError(null);
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : 'Could not save your language preference.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-2">
      
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-agri-green-900">
            {t.nav.profile} & Settings
          </h1>
          <p className="text-xs font-semibold text-gray-600">
            {language === 'hi' ? 'अपनी व्यक्तिगत और खेत की जानकारी प्रबंधित करें' : 'Manage your farmer identity and land parameters'}
          </p>
        </div>

        <Button variant="danger" size="sm" onClick={handleLogout}>
          <LogOut className="w-4 h-4 mr-1" />
          <span>{t.nav.logout}</span>
        </Button>
      </div>

      {isSaved && (
        <div className="p-3 bg-emerald-100 text-emerald-900 font-bold text-xs rounded-xl border border-emerald-300 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>Profile details saved successfully!</span>
        </div>
      )}
      {statusError && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-800">{statusError}</p>}
      {logoutError && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-800">{logoutError}</p>}

      {/* Profile Form */}
      <Card className="space-y-4 border-emerald-200">
        <h3 className="text-base font-extrabold text-agri-green-900 flex items-center space-x-2">
          <User className="w-5 h-5 text-agri-green-700" />
          <span>Personal Information</span>
        </h3>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="profile-email" className="block text-xs font-extrabold text-agri-green-900 mb-1">Email address</label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50 font-bold text-sm"
              />
            </div>
            
            <div>
              <label htmlFor="profile-name" className="block text-xs font-extrabold text-agri-green-900 mb-1">Full Name</label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 font-bold text-sm"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-xs font-extrabold text-agri-green-900 mb-1">Phone Number</label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 font-bold text-sm"
              />
            </div>

          </div>

          <div>
            <label htmlFor="profile-village" className="block text-xs font-extrabold text-agri-green-900 mb-1">Village / Town</label>
            <input
              id="profile-village"
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-300 font-bold text-sm"
            />
          </div>

          <div>
            <label htmlFor="profile-address" className="block text-xs font-extrabold text-agri-green-900 mb-1">Address</label>
            <input
              id="profile-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-300 font-bold text-sm"
              maxLength={200}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-district" className="block text-xs font-extrabold text-agri-green-900 mb-1">District</label>
              <input
                id="profile-district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 font-bold text-sm"
                maxLength={80}
              />
            </div>
            <div>
              <label htmlFor="profile-state" className="block text-xs font-extrabold text-agri-green-900 mb-1">State</label>
              <input
                id="profile-state"
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full p-3 rounded-xl border border-gray-300 font-bold text-sm"
                maxLength={80}
              />
            </div>
          </div>

          <Button type="submit" size="md" disabled={isSaving}>
            <span>{isSaving ? 'Saving…' : t.common.save}</span>
          </Button>
        </form>
      </Card>

      {/* Farm Overview Card */}
      <Card className="space-y-3 border-emerald-200 bg-emerald-50/30">
        <h3 className="text-base font-extrabold text-agri-green-900 flex items-center space-x-2">
          <Droplets className="w-5 h-5 text-agri-green-700" />
          <span>Registered Farm Parameters</span>
        </h3>

        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-5">
          <div className="p-3 bg-white rounded-xl border border-emerald-100">
            <span className="text-gray-500 block text-[10px] font-semibold">{t.common.landSize}</span>
            <span className="text-sm font-black text-agri-green-900">{farm?.land_size != null ? `${farm.land_size} ${farm.land_unit || 'acres'}` : '—'}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-emerald-100">
            <span className="text-gray-500 block text-[10px] font-semibold">{t.common.irrigation}</span>
            <span className="text-sm font-black text-agri-green-900">{farm?.irrigation_type || '—'}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-emerald-100">
            <span className="text-gray-500 block text-[10px] font-semibold">{t.common.soilType}</span>
            <span className="text-sm font-black text-agri-green-900">{farm?.soil_type || '—'}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-emerald-100">
            <span className="text-gray-500 block text-[10px] font-semibold">Soil pH</span>
            <span className="text-sm font-black text-agri-green-900">{farm?.soil_ph ?? '—'}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-emerald-100">
            <span className="text-gray-500 block text-[10px] font-semibold">{t.common.currentCrop}</span>
            <span className="text-sm font-black text-agri-green-900">{activeCrop?.crop_name || '—'}</span>
          </div>
        </div>
      </Card>

      {/* Language Preference Card */}
      <Card className="flex items-center justify-between border-emerald-200">
        <div className="flex items-center space-x-3">
          <Languages className="w-6 h-6 text-agri-green-700" />
          <div>
            <h4 className="text-sm font-extrabold text-agri-green-900">App Language Preference</h4>
            <p className="text-xs text-gray-500">Currently set to {language === 'hi' ? 'हिंदी (Hindi)' : 'English'}</p>
          </div>
        </div>

        <div className="flex space-x-2">
          <Button
            variant={language === 'hi' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => { void handleLanguageChange('hi'); }}
          >
            हिंदी
          </Button>
          <Button
            variant={language === 'en' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => { void handleLanguageChange('en'); }}
          >
            English
          </Button>
        </div>
      </Card>

    </div>
  );
}
