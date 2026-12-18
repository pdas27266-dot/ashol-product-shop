import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, MapPin, Search, Truck, X } from 'lucide-react';
import type { DeliveryZone, Language } from '../types/store';
import {
  findDistrictByValue,
  getDeliveryZoneForDistrict,
  searchDistricts,
  searchThanasInDistrict,
} from '../data/bangladeshLocations';
import { formatBdt } from '../utils/commerce';

interface BangladeshLocationPickerProps {
  lang: Language;
  district: string;
  thana: string;
  onChange: (next: { district: string; thana: string; deliveryZone: DeliveryZone }) => void;
  districtError?: string;
  thanaError?: string;
  brahmanbariaFee?: number;
  outsideFee?: number;
  districtStepBadge?: string;
  thanaStepBadge?: string;
  showDeliveryBanner?: boolean;
  compact?: boolean;
}

export const BangladeshLocationPicker: React.FC<BangladeshLocationPickerProps> = ({
  lang,
  district,
  thana,
  onChange,
  districtError,
  thanaError,
  brahmanbariaFee = 70,
  outsideFee = 120,
  districtStepBadge,
  thanaStepBadge,
  showDeliveryBanner = true,
  compact = false,
}) => {
  const [districtOpen, setDistrictOpen] = useState(false);
  const [thanaOpen, setThanaOpen] = useState(false);
  const [districtSearch, setDistrictSearch] = useState('');
  const [thanaSearch, setThanaSearch] = useState('');

  const districtWrapRef = useRef<HTMLDivElement>(null);
  const thanaWrapRef = useRef<HTMLDivElement>(null);
  const districtSearchRef = useRef<HTMLInputElement>(null);
  const thanaSearchRef = useRef<HTMLInputElement>(null);

  const selectedDistrictObj = useMemo(() => findDistrictByValue(district), [district]);
  const filteredDistricts = useMemo(() => searchDistricts(districtSearch), [districtSearch]);
  const filteredThanas = useMemo(
    () => (selectedDistrictObj ? searchThanasInDistrict(selectedDistrictObj.en, thanaSearch) : []),
    [selectedDistrictObj, thanaSearch]
  );

  const deliveryZone: DeliveryZone = selectedDistrictObj
    ? getDeliveryZoneForDistrict(selectedDistrictObj.en)
    : 'brahmanbaria';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (districtWrapRef.current && !districtWrapRef.current.contains(e.target as Node)) {
        setDistrictOpen(false);
      }
      if (thanaWrapRef.current && !thanaWrapRef.current.contains(e.target as Node)) {
        setThanaOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (districtOpen) {
      setTimeout(() => districtSearchRef.current?.focus(), 40);
    } else {
      setDistrictSearch('');
    }
  }, [districtOpen]);

  useEffect(() => {
    if (thanaOpen) {
      setTimeout(() => thanaSearchRef.current?.focus(), 40);
    } else {
      setThanaSearch('');
    }
  }, [thanaOpen]);

  const handleSelectDistrict = (districtEn: string) => {
    const nextZone = getDeliveryZoneForDistrict(districtEn);
    const sameDistrict =
      selectedDistrictObj && selectedDistrictObj.en.toLowerCase() === districtEn.toLowerCase();
    onChange({
      district: districtEn,
      thana: sameDistrict ? thana : '',
      deliveryZone: nextZone,
    });
    setDistrictOpen(false);
    setDistrictSearch('');
    // Automatically guide beginner right into Thana selection when switching district
    if (!sameDistrict) {
      setTimeout(() => setThanaOpen(true), 60);
    }
  };

  const handleSelectThana = (thanaEn: string) => {
    onChange({
      district: selectedDistrictObj?.en || district,
      thana: thanaEn,
      deliveryZone,
    });
    setThanaOpen(false);
    setThanaSearch('');
  };

  const selectedThanaObj = useMemo(() => {
    if (!selectedDistrictObj || !thana) return undefined;
    const lower = thana.trim().toLowerCase();
    return selectedDistrictObj.thanas.find(
      (t) => t.en.toLowerCase() === lower || t.bn.toLowerCase() === lower
    );
  }, [selectedDistrictObj, thana]);

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {/* Step A: District Selector with Search */}
      <div ref={districtWrapRef} className="relative">
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#111827]">
          {districtStepBadge && (
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#111827] text-[10px] font-black text-white">
              {districtStepBadge}
            </span>
          )}
          <span>
            {lang === 'bn' ? 'আপনার জেলা নির্বাচন করুন' : 'Select Your District'}
          </span>
          <span className="text-[#EA580C]">*</span>
        </label>

        <button
          type="button"
          data-testid="district-picker-trigger"
          onClick={() => {
            setDistrictOpen((prev) => !prev);
            setThanaOpen(false);
          }}
          className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm transition ${
            districtError
              ? 'border-red-400 ring-2 ring-red-100'
              : districtOpen
                ? 'border-[#F97316] ring-2 ring-[#F97316]/15'
                : 'border-slate-200 hover:border-slate-300'
          }`}
          aria-expanded={districtOpen}
        >
          <span className="flex min-w-0 items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#F97316]" />
            {selectedDistrictObj ? (
              <span className="truncate font-semibold text-[#111827]">
                {lang === 'bn'
                  ? `${selectedDistrictObj.bn} (${selectedDistrictObj.en})`
                  : `${selectedDistrictObj.en} (${selectedDistrictObj.bn})`}
              </span>
            ) : (
              <span className="truncate text-slate-400">
                {lang === 'bn'
                  ? 'জেলা খুঁজুন ও সিলেক্ট করুন (যেমন: ব্রাহ্মণবাড়িয়া, ঢাকা)...'
                  : 'Tap to search & select district (e.g. Brahmanbaria, Dhaka)...'}
              </span>
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              districtOpen ? 'rotate-180 text-[#F97316]' : ''
            }`}
          />
        </button>

        {districtOpen && (
          <div
            data-testid="district-picker-dropdown"
            className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 bg-[#F8FAFC] p-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={districtSearchRef}
                  type="text"
                  data-testid="district-search-input"
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'জেলার নাম লিখুন (বাংলা বা English)...'
                      : 'Search district (English or বাংলা)...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-[#111827] placeholder:text-slate-400 focus:border-[#F97316] focus:outline-none"
                />
                {districtSearch && (
                  <button
                    type="button"
                    onClick={() => setDistrictSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto p-1.5">
              {filteredDistricts.length === 0 ? (
                <p className="px-3 py-5 text-center text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'কোনো জেলা পাওয়া যায়নি। অন্য বানানে চেষ্টা করুন।'
                    : 'No matching district found.'}
                </p>
              ) : (
                filteredDistricts.map((d) => {
                  const isSelected = selectedDistrictObj?.id === d.id;
                  const isLocal = d.id === 'brahmanbaria';
                  return (
                    <button
                      key={d.id}
                      type="button"
                      data-testid={`district-option-${d.id}`}
                      onClick={() => handleSelectDistrict(d.en)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        isSelected
                          ? 'bg-orange-50 font-bold text-[#EA580C]'
                          : 'text-[#111827] hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">
                          {lang === 'bn' ? d.bn : d.en}
                        </span>
                        <span className="ml-1.5 text-xs text-slate-400">
                          {lang === 'bn' ? d.en : d.bn}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            isLocal
                              ? 'bg-[#F97316] text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {formatBdt(isLocal ? brahmanbariaFee : outsideFee, lang)}
                        </span>
                        {isSelected && <Check className="h-4 w-4 text-[#F97316]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {districtError && (
          <p className="mt-1 text-xs font-semibold text-red-600">{districtError}</p>
        )}
      </div>

      {/* Step B: Dependent Thana / Upazila Selector with Search */}
      <div ref={thanaWrapRef} className="relative">
        <label className="mb-1.5 flex items-center justify-between gap-1.5 text-xs font-bold text-[#111827]">
          <span className="flex items-center gap-1.5">
            {thanaStepBadge && (
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black text-white ${
                  selectedDistrictObj ? 'bg-[#111827]' : 'bg-slate-300'
                }`}
              >
                {thanaStepBadge}
              </span>
            )}
            <span>
              {lang === 'bn' ? 'থানা / উপজেলা নির্বাচন করুন' : 'Select Thana / Upazila'}
            </span>
            <span className="text-[#EA580C]">*</span>
          </span>
          {selectedDistrictObj && (
            <span className="text-[11px] font-semibold text-slate-500">
              {lang === 'bn'
                ? `${selectedDistrictObj.bn}-এর ${selectedDistrictObj.thanas.length}টি থানা`
                : `${selectedDistrictObj.thanas.length} areas in ${selectedDistrictObj.en}`}
            </span>
          )}
        </label>

        <button
          type="button"
          data-testid="thana-picker-trigger"
          disabled={!selectedDistrictObj}
          onClick={() => {
            if (!selectedDistrictObj) return;
            setThanaOpen((prev) => !prev);
            setDistrictOpen(false);
          }}
          className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
            !selectedDistrictObj
              ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
              : thanaError
                ? 'border-red-400 bg-white ring-2 ring-red-100'
                : thanaOpen
                  ? 'border-[#F97316] bg-white ring-2 ring-[#F97316]/15'
                  : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
          aria-expanded={thanaOpen}
        >
          <span className="truncate">
            {!selectedDistrictObj ? (
              <span className="text-slate-400">
                {lang === 'bn'
                  ? 'আগে উপরে জেলা সিলেক্ট করুন'
                  : 'Please select a district first'}
              </span>
            ) : selectedThanaObj ? (
              <span className="font-semibold text-[#111827]">
                {lang === 'bn'
                  ? `${selectedThanaObj.bn} (${selectedThanaObj.en})`
                  : `${selectedThanaObj.en} (${selectedThanaObj.bn})`}
              </span>
            ) : thana ? (
              <span className="font-semibold text-[#111827]">{thana}</span>
            ) : (
              <span className="text-slate-400">
                {lang === 'bn'
                  ? `${selectedDistrictObj.bn}-এর থানা খুঁজুন ও সিলেক্ট করুন...`
                  : `Search & select thana in ${selectedDistrictObj.en}...`}
              </span>
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              thanaOpen ? 'rotate-180 text-[#F97316]' : ''
            }`}
          />
        </button>

        {thanaOpen && selectedDistrictObj && (
          <div
            data-testid="thana-picker-dropdown"
            className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="border-b border-slate-100 bg-[#F8FAFC] p-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={thanaSearchRef}
                  type="text"
                  data-testid="thana-search-input"
                  value={thanaSearch}
                  onChange={(e) => setThanaSearch(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? `${selectedDistrictObj.bn}-এর থানা/উপজেলা খুঁজুন...`
                      : `Search thana/upazila in ${selectedDistrictObj.en}...`
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-[#111827] placeholder:text-slate-400 focus:border-[#F97316] focus:outline-none"
                />
                {thanaSearch && (
                  <button
                    type="button"
                    onClick={() => setThanaSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto p-1.5">
              {filteredThanas.length === 0 ? (
                <p className="px-3 py-5 text-center text-xs text-slate-500">
                  {lang === 'bn'
                    ? 'কোনো থানা পাওয়া যায়নি। অন্য বানানে চেষ্টা করুন।'
                    : 'No matching thana found in this district.'}
                </p>
              ) : (
                filteredThanas.map((t) => {
                  const isSelected =
                    thana.trim().toLowerCase() === t.en.toLowerCase() ||
                    thana.trim().toLowerCase() === t.bn.toLowerCase();
                  return (
                    <button
                      key={t.en}
                      type="button"
                      data-testid={`thana-option-${t.en.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      onClick={() => handleSelectThana(t.en)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        isSelected
                          ? 'bg-orange-50 font-bold text-[#EA580C]'
                          : 'text-[#111827] hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">
                          {lang === 'bn' ? t.bn : t.en}
                        </span>
                        <span className="ml-1.5 text-xs text-slate-400">
                          {lang === 'bn' ? t.en : t.bn}
                        </span>
                      </div>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-[#F97316]" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {thanaError && (
          <p className="mt-1 text-xs font-semibold text-red-600">{thanaError}</p>
        )}
      </div>

      {/* Automatic Delivery Charge Confirmation Pill (Zero Confusion for Beginners) */}
      {showDeliveryBanner && selectedDistrictObj && (
        <div
          data-testid="auto-delivery-banner"
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            deliveryZone === 'brahmanbaria'
              ? 'border-[#F97316]/35 bg-orange-50/70 text-[#111827]'
              : 'border-slate-200 bg-[#F8FAFC] text-[#111827]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 shrink-0 text-[#F97316]" />
            <div>
              <p className="font-bold">
                {deliveryZone === 'brahmanbaria'
                  ? lang === 'bn'
                    ? 'ব্রাহ্মণবাড়িয়ার ভিতরে ডেলিভারি'
                    : 'Inside Brahmanbaria Delivery'
                  : lang === 'bn'
                    ? `${selectedDistrictObj.bn} হোম ডেলিভারি`
                    : `Nationwide Delivery (${selectedDistrictObj.en})`}
              </p>
              <p className="text-[11px] text-slate-500">
                {deliveryZone === 'brahmanbaria'
                  ? lang === 'bn'
                    ? 'দ্রুত ২৪ ঘণ্টায় ক্যাশ অন ডেলিভারি'
                    : 'Fast 24-hour Cash on Delivery'
                  : lang === 'bn'
                    ? '২–৩ দিনে সারা বাংলাদেশে কুরিয়ার (COD)'
                    : '2–3 days nationwide courier (Cash on Delivery)'}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-[#111827] px-2.5 py-1 text-xs font-extrabold text-white">
            {formatBdt(
              deliveryZone === 'brahmanbaria' ? brahmanbariaFee : outsideFee,
              lang
            )}
          </span>
        </div>
      )}
    </div>
  );
};
