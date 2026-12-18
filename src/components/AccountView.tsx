import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  Phone,
  Receipt,
  Save,
  ShieldCheck,
  User as UserIcon,
  UserCog,
} from 'lucide-react';
import type {
  DeliveryZone,
  Language,
  OrderRecord,
  PanelRole,
  UserProfileData,
} from '../types/store';
import type { StoreTranslations } from '../data/translations';
import type { AuthModalMode } from './AuthModal';
import { formatBdt, isValidBangladeshPhone } from '../utils/commerce';
import { getDeliveryZoneForDistrict } from '../data/bangladeshLocations';
import { BangladeshLocationPicker } from './BangladeshLocationPicker';

interface AccountViewProps {
  lang: Language;
  t: StoreTranslations;
  authReady: boolean;
  isSignedIn: boolean;
  panelRole: PanelRole | null;
  photoURL?: string | null;
  profile: UserProfileData | null;
  orders: OrderRecord[];
  onOpenAuth: (mode: AuthModalMode) => void;
  onOpenAdmin: () => void;
  onSignOut: () => Promise<void>;
  onSaveProfile: (payload: {
    displayName: string;
    phone: string;
    district: string;
    thana?: string;
    address: string;
    deliveryZone: DeliveryZone;
  }) => Promise<void>;
  onViewReceipt: (order: OrderRecord) => void;
  onCancelOrder: (orderId: string) => Promise<void>;
}

export function AccountView({
  lang,
  t,
  authReady,
  isSignedIn,
  panelRole,
  photoURL,
  profile,
  orders,
  onOpenAuth,
  onOpenAdmin,
  onSignOut,
  onSaveProfile,
  onViewReceipt,
  onCancelOrder,
}: AccountViewProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [district, setDistrict] = useState(profile?.district || 'Brahmanbaria');
  const [thana, setThana] = useState(profile?.thana || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>(
    profile?.deliveryZone || 'brahmanbaria'
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const initDist =
      profile.district || (profile.deliveryZone === 'brahmanbaria' ? 'Brahmanbaria' : 'Dhaka');
    setDisplayName(profile.displayName);
    setPhone(profile.phone);
    setDistrict(initDist);
    setThana(profile.thana || '');
    setAddress(profile.address);
    setDeliveryZone(getDeliveryZoneForDistrict(initDist));
  }, [profile]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedSuccess(false);

    if (displayName.trim().length < 2) {
      setFormError(
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার নাম লিখুন।'
          : 'Please enter your name (at least 2 characters).'
      );
      return;
    }

    if (phone.trim() && !isValidBangladeshPhone(phone.trim())) {
      setFormError(
        lang === 'bn'
          ? 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
          : 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).'
      );
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        phone: phone.trim(),
        district: district.trim() || (deliveryZone === 'brahmanbaria' ? 'Brahmanbaria' : 'Dhaka'),
        thana: thana.trim(),
        address: address.trim(),
        deliveryZone,
      });
      setSavedSuccess(true);
      window.setTimeout(() => setSavedSuccess(false), 3000);
    } catch {
      setFormError(
        lang === 'bn'
          ? 'ঠিকানা সেভ করা যায়নি। আবার চেষ্টা করুন।'
          : 'Could not save delivery details. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (!authReady && !isSignedIn) {
    return (
      <section className="py-12 max-w-xl mx-auto px-4">
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-3xl p-8 text-center animate-pulse">
          <div className="w-16 h-16 rounded-full bg-slate-200 mx-auto mb-4" />
          <div className="h-5 bg-slate-200 rounded w-48 mx-auto mb-2" />
          <div className="h-4 bg-slate-200 rounded w-64 mx-auto" />
        </div>
      </section>
    );
  }

  // Signed-out Account Screen — Login & Register open the dedicated AuthModal
  if (!isSignedIn || !profile) {
    return (
      <section className="py-6 sm:py-10 max-w-2xl mx-auto space-y-6">
        <div className="bg-[#F8FAFC] border border-slate-200/90 rounded-3xl p-6 sm:p-10 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-white border border-slate-200 text-[#111827] flex items-center justify-center shadow-xs mb-4">
            <UserIcon className="w-8 h-8" />
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] [text-wrap:balance]">
            {t.accountSignedOutTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
            {t.accountSignedOutSubtitle}
          </p>

          {/* Side-by-side Login (solid orange #F97316) and Register (white with black border) */}
          <div className="mt-6 grid grid-cols-2 gap-3 max-w-sm mx-auto">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[46px] px-4 py-3 rounded-xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-sm font-extrabold transition-all shadow-sm cursor-pointer"
            >
              {t.loginBtn}
            </button>

            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="min-h-[46px] px-4 py-3 rounded-xl bg-white hover:bg-slate-50 border-2 border-[#111827] text-[#111827] text-sm font-extrabold transition-colors cursor-pointer"
            >
              {t.registerBtn}
            </button>
          </div>
        </div>

        {/* Device guest orders if any */}
        {orders.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-extrabold text-[#111827] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#F97316]" />
              <span>{t.guestOrdersNote}</span>
            </h2>
            <div className="space-y-2.5">
              {orders.map((order) => (
                <div
                  key={order.orderId}
                  className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-mono-tabular text-sm font-extrabold text-[#111827]">
                      {order.orderId}
                    </p>
                    <p className="text-xs text-emerald-700 font-semibold mt-0.5">
                      {t.statuses[order.status]}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-[#F97316] tabular-nums">
                      {formatBdt(order.total, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewReceipt(order)}
                      className="px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      {t.viewReceipt}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  // Signed-in Account Dashboard (unified for Username/Phone + Password AND Google)
  const secondaryIdentity =
    profile.identifier || profile.phone || profile.email || 'Ashol Product Shop Member';

  return (
    <section className="py-6 sm:py-8 max-w-4xl mx-auto space-y-6">
      {/* User Header Card */}
      <div className="bg-[#111827] text-white rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {photoURL ? (
            <img
              src={photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full border-2 border-[#F97316] object-cover shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#F97316] text-white flex items-center justify-center font-extrabold text-xl shrink-0">
              {(profile.displayName || 'A').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold truncate" data-testid="account-user-name">
              {profile.displayName}
            </h1>
            <p
              className="text-xs sm:text-sm text-slate-300 truncate flex items-center gap-1.5 mt-0.5 tabular-nums"
              data-testid="account-user-identifier"
            >
              <Phone className="w-3.5 h-3.5 text-[#F97316] shrink-0" aria-hidden="true" />
              <span>{secondaryIdentity}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.signOutBtn}</span>
        </button>
      </div>

      {/* Role-Protected Access Card (ONLY rendered for Owner or Active Moderator) */}
      {panelRole && (
        <div
          data-testid="account-admin-card"
          className="bg-orange-50 border-2 border-[#F97316] rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#111827] text-[#F97316] flex items-center justify-center shrink-0">
              {panelRole === 'moderator' ? (
                <UserCog className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827]">
                {panelRole === 'moderator'
                  ? lang === 'bn'
                    ? 'মডারেটর প্যানেল'
                    : 'Moderator Panel'
                  : t.adminDashboardTitle}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {panelRole === 'moderator'
                  ? lang === 'bn'
                    ? 'স্টোর মালিক কর্তৃক প্রদত্ত অনুমতি অনুযায়ী অর্ডার ও স্টোর পরিচালনা করুন'
                    : 'Manage store operations according to your assigned moderator permissions'
                  : t.adminDashboardSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAdmin}
            data-testid="account-open-admin-btn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <span>
              {panelRole === 'moderator'
                ? lang === 'bn'
                  ? 'মডারেটর প্যানেল খুলুন'
                  : 'Open Moderator Panel'
                : t.adminDashboardBtn}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Bangladesh Delivery Address (District / Zone + Full Address) */}
        <form
          onSubmit={handleProfileSave}
          className="lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-3xl p-5 space-y-4 self-start"
        >
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#F97316]" />
            <h2 className="text-base font-extrabold text-[#111827]">
              {t.savedAddressTitle}
            </h2>
          </div>

          <div>
            <label htmlFor="prof-name" className="block text-xs font-bold text-slate-700 mb-1">
              {t.customerNameLabel}
            </label>
            <input
              id="prof-name"
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-bold text-slate-700 mb-1">
              {t.phoneLabel}
            </label>
            <input
              id="prof-phone"
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t.phonePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm tabular-nums focus:border-[#F97316] focus:outline-none"
            />
          </div>

          <BangladeshLocationPicker
            lang={lang}
            district={district}
            thana={thana}
            compact
            onChange={({ district: nextD, thana: nextT, deliveryZone: nextZ }) => {
              setDistrict(nextD);
              setThana(nextT);
              setDeliveryZone(nextZ);
            }}
          />

          <div>
            <label htmlFor="prof-address" className="block text-xs font-bold text-slate-700 mb-1">
              {t.addressLabel}
            </label>
            <textarea
              id="prof-address"
              rows={3}
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t.addressPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm resize-none focus:border-[#F97316] focus:outline-none"
            />
          </div>

          {formError && (
            <p className="text-xs text-red-600 font-medium" role="alert">
              {formError}
            </p>
          )}
          {savedSuccess && (
            <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.addressSavedToast}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{t.saveAddressBtn}</span>
          </button>
        </form>

        {/* Order History & Tracking */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#F97316]" />
            <h2 className="text-base font-extrabold text-[#111827]">{t.orderHistoryTitle}</h2>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center bg-[#F8FAFC] rounded-2xl border border-slate-200/70">
              <Package className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm text-slate-500">{t.noOrdersYet}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order.orderId}
                  className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-tabular text-sm font-extrabold text-[#111827]">
                        {order.orderId}
                      </span>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          order.status === 'cancelled'
                            ? 'text-slate-500'
                            : 'text-emerald-700'
                        }`}
                      >
                        {t.statuses[order.status]}
                      </p>
                    </div>
                    <span className="text-base font-extrabold text-[#F97316] tabular-nums">
                      {formatBdt(order.total, lang)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2">
                    {order.itemLines.join(' · ')}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>{t.viewReceipt}</span>
                    </button>
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order.orderId)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 hover:border-red-500 hover:text-red-600 text-xs font-bold text-slate-600 transition-colors cursor-pointer"
                      >
                        {t.cancelOrder}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
