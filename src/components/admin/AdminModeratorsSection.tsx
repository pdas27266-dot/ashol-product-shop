import { useState, type FormEvent } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  PauseCircle,
  Phone,
  PlayCircle,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AdminModerator, Language, ModeratorPermissions } from '../../types/store';
import { AUTHORIZED_ADMIN_EMAIL, normalizeModeratorIdentifier } from '../../utils/admin';
import { toLocalizedDigits } from '../../utils/commerce';

interface AdminModeratorsSectionProps {
  lang: Language;
  moderators: AdminModerator[];
  onCreateModerator: (payload: {
    fullName: string;
    identifier: string;
    roleLabel: string;
    password?: string;
    permissions: ModeratorPermissions;
  }) => Promise<void>;
  onUpdateModerator: (
    modId: string,
    payload: {
      fullName?: string;
      roleLabel?: string;
      active?: boolean;
      permissions?: ModeratorPermissions;
      password?: string;
    }
  ) => Promise<void>;
  onDeleteModerator: (modId: string) => Promise<void>;
}

const ROLE_PRESETS: {
  id: string;
  en: string;
  bn: string;
  permissions: ModeratorPermissions;
}[] = [
  {
    id: 'order_mgr',
    en: 'Order Manager',
    bn: 'অর্ডার ম্যানেজার',
    permissions: { manageOrders: true, manageProducts: false, viewFinance: false },
  },
  {
    id: 'product_mgr',
    en: 'Product Manager',
    bn: 'প্রোডাক্ট ম্যানেজার',
    permissions: { manageOrders: false, manageProducts: true, viewFinance: false },
  },
  {
    id: 'store_ops',
    en: 'Store Operator',
    bn: 'স্টোর অপারেটর',
    permissions: { manageOrders: true, manageProducts: true, viewFinance: false },
  },
  {
    id: 'co_admin',
    en: 'Co-Manager',
    bn: 'কো-ম্যানেজার',
    permissions: { manageOrders: true, manageProducts: true, viewFinance: true },
  },
];

const PERMISSION_META: {
  key: keyof ModeratorPermissions;
  en: string;
  bn: string;
  hintEn: string;
  hintBn: string;
}[] = [
  {
    key: 'manageOrders',
    en: 'Manage Orders',
    bn: 'অর্ডার ম্যানেজমেন্ট',
    hintEn: 'Confirm, ship, print parcel slips & add manual COD orders',
    hintBn: 'অর্ডার কনফার্ম, শিপ, পার্সেল স্লিপ প্রিন্ট ও ম্যানুয়াল অর্ডার',
  },
  {
    key: 'manageProducts',
    en: 'Products, Categories & Banners',
    bn: 'প্রোডাক্ট, ক্যাটাগরি ও ব্যানার',
    hintEn: 'Add/edit products, categories, stock, flash deals & hero banners',
    hintBn: 'প্রোডাক্ট, ক্যাটাগরি, স্টক, ফ্ল্যাশ সেল ও হিরো ব্যানার নিয়ন্ত্রণ',
  },
  {
    key: 'viewFinance',
    en: 'Profit & Expenses',
    bn: 'লাভ ও খরচ',
    hintEn: 'View net profit, wholesale cost & business expense ledger',
    hintBn: 'নেট লাভ, ক্রয়মূল্য ও ব্যবসার খরচের হিসাব দেখা',
  },
];

export function AdminModeratorsSection({
  lang,
  moderators,
  onCreateModerator,
  onUpdateModerator,
  onDeleteModerator,
}: AdminModeratorsSectionProps) {
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [roleLabel, setRoleLabel] = useState('Order Manager');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [permissions, setPermissions] = useState<ModeratorPermissions>({
    manageOrders: true,
    manageProducts: false,
    viewFinance: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Per-row actions
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [resetPassId, setResetPassId] = useState<string | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');
  const [resetPassError, setResetPassError] = useState('');

  const parsedIdent = normalizeModeratorIdentifier(identifier);
  const isEmailInput = parsedIdent?.kind === 'email';

  const activeCount = moderators.filter((m) => m.active).length;

  const applyPreset = (preset: (typeof ROLE_PRESETS)[number]) => {
    setRoleLabel(preset.en);
    setPermissions({ ...preset.permissions });
  };

  const toggleCreatePerm = (key: keyof ModeratorPermissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg(lang === 'bn' ? 'মডারেটরের নাম লিখুন (কমপক্ষে ২ অক্ষর)।' : 'Enter full name (min 2 chars).');
      return;
    }

    const norm = normalizeModeratorIdentifier(identifier);
    if (!norm) {
      setErrorMsg(
        lang === 'bn'
          ? 'সঠিক Gmail/ইমেইল, বাংলাদেশি ফোন নম্বর (01XXXXXXXXX), বা ইউজারনেম দিন।'
          : 'Enter a valid Gmail/email, BD phone (01XXXXXXXXX), or username.'
      );
      return;
    }

    if (!permissions.manageOrders && !permissions.manageProducts && !permissions.viewFinance) {
      setErrorMsg(
        lang === 'bn'
          ? 'কমপক্ষে একটি পারমিশন সিলেক্ট করুন।'
          : 'Select at least one permission.'
      );
      return;
    }

    if (norm.kind !== 'email' && password.length < 6) {
      setErrorMsg(
        lang === 'bn'
          ? 'ফোন বা ইউজারনেম মডারেটরের জন্য কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।'
          : 'Password (min 6 chars) is required for phone or username login.'
      );
      return;
    }

    if (password.length > 0 && password.length < 6) {
      setErrorMsg(lang === 'bn' ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateModerator({
        fullName: fullName.trim(),
        identifier: identifier.trim(),
        roleLabel: roleLabel.trim() || 'Moderator',
        password: password || undefined,
        permissions,
      });
      setFullName('');
      setIdentifier('');
      setPassword('');
      setRoleLabel('Order Manager');
      setPermissions({ manageOrders: true, manageProducts: false, viewFinance: false });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add moderator.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleExistingPerm = async (
    mod: AdminModerator,
    key: keyof ModeratorPermissions
  ) => {
    const nextPerms: ModeratorPermissions = {
      ...mod.permissions,
      [key]: !mod.permissions[key],
    };
    if (!nextPerms.manageOrders && !nextPerms.manageProducts && !nextPerms.viewFinance) {
      return;
    }
    setBusyId(mod.id);
    try {
      await onUpdateModerator(mod.id, { permissions: nextPerms });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (mod: AdminModerator) => {
    setBusyId(mod.id);
    try {
      await onUpdateModerator(mod.id, { active: !mod.active });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNewPassword = async (modId: string) => {
    setResetPassError('');
    if (resetPassValue.length < 6) {
      setResetPassError(lang === 'bn' ? 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।' : 'Min 6 characters.');
      return;
    }
    setBusyId(modId);
    try {
      await onUpdateModerator(modId, { password: resetPassValue });
      setResetPassId(null);
      setResetPassValue('');
    } catch (err) {
      setResetPassError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (modId: string) => {
    setBusyId(modId);
    try {
      await onDeleteModerator(modId);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Column: Add Moderator Form */}
      <form
        onSubmit={handleCreateSubmit}
        className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-5 space-y-4 self-start"
      >
        <div className="pb-3 border-b border-gray-100">
          <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#F97316]" />
            {lang === 'bn' ? 'নতুন মডারেটর যোগ করুন' : 'Add Moderator / Team Member'}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {lang === 'bn'
              ? 'Gmail দিয়ে Google লগইন অথবা ফোন/ইউজারনেম ও পাসওয়ার্ড দিয়ে এক্সেস দিন'
              : 'Grant role-limited access via Gmail (Google Sign-In) or Phone / Username + Password'}
          </p>
        </div>

        {/* Quick Role Presets */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500 mb-1.5">
            {lang === 'bn' ? 'কুইক রোল প্রিসেট' : 'Quick Role Preset'}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {ROLE_PRESETS.map((preset) => {
              const selected = roleLabel === preset.en;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold text-left transition-colors ${
                    selected
                      ? 'border-[#F97316] bg-orange-50 text-[#EA580C]'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {preset[lang]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="mod-fullname" className="block text-xs font-bold text-gray-700 mb-1">
              {lang === 'bn' ? 'মডারেটরের নাম *' : 'Full Name *'}
            </label>
            <input
              id="mod-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: করিম স্টাফ' : 'e.g., Karim Staff'}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <div>
            <label htmlFor="mod-role" className="block text-xs font-bold text-gray-700 mb-1">
              {lang === 'bn' ? 'পদবী / রোল' : 'Role Label'}
            </label>
            <input
              id="mod-role"
              type="text"
              value={roleLabel}
              onChange={(e) => setRoleLabel(e.target.value)}
              placeholder="Order Manager"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="mod-identifier" className="block text-xs font-bold text-gray-700 mb-1">
            {lang === 'bn' ? 'Gmail / ফোন নম্বর / ইউজারনেম *' : 'Gmail / Phone / Username *'}
          </label>
          <input
            id="mod-identifier"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'staff@gmail.com বা 017XXXXXXXX বা karim_mod'
                : 'staff@gmail.com or 017XXXXXXXX or karim_mod'
            }
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
          />
          <p className="text-[11px] text-gray-500 mt-1">
            {isEmailInput
              ? lang === 'bn'
                ? 'এই Gmail দিয়ে "Continue with Google" করলেই মডারেটর প্যানেল খুলবে।'
                : 'Gmail detected: moderator can sign in via "Continue with Google" (password optional).'
              : lang === 'bn'
                ? 'ফোন বা ইউজারনেম দিলে নিচে পাসওয়ার্ড সেট করে দিন — সাধারণ লগইন ফর্ম দিয়ে ঢুকতে পারবে।'
                : 'Phone/username moderators sign in directly through the standard Login modal.'}
          </p>
        </div>

        <div>
          <label htmlFor="mod-password" className="block text-xs font-bold text-gray-700 mb-1">
            {isEmailInput
              ? lang === 'bn'
                ? 'পাসওয়ার্ড (Gmail এর জন্য ঐচ্ছিক)'
                : 'Password (Optional for Gmail)'
              : lang === 'bn'
                ? 'লগইন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *'
                : 'Login Password (min 6 chars) *'}
          </label>
          <div className="relative">
            <input
              id="mod-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isEmailInput ? 'Optional' : '••••••••'}
              className="w-full px-3 py-2 pr-9 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-[#F97316]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Granular Permissions */}
        <div>
          <p className="text-xs font-bold text-gray-700 mb-2">
            {lang === 'bn' ? 'পারমিশন সেট করুন *' : 'Section Permissions *'}
          </p>
          <div className="space-y-2">
            {PERMISSION_META.map((perm) => {
              const checked = permissions[perm.key];
              return (
                <label
                  key={perm.key}
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                    checked ? 'border-[#F97316] bg-orange-50/50' : 'border-gray-200 bg-[#F8FAFC]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCreatePerm(perm.key)}
                    className="mt-0.5 w-4 h-4 accent-[#F97316]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#111827]">{perm[lang]}</p>
                    <p className="text-[11px] text-gray-500">
                      {lang === 'bn' ? perm.hintBn : perm.hintEn}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
          <p className="text-[11px] text-gray-500 mt-2">
            {lang === 'bn'
              ? 'নিরাপত্তার জন্য মডারেটররা কখনোই নতুন মডারেটর যোগ বা মুছতে পারবে না।'
              : 'Security rule: Moderators can never view or modify team access settings.'}
          </p>
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-extrabold transition-colors disabled:opacity-50"
        >
          {submitting
            ? lang === 'bn'
              ? 'যোগ করা হচ্ছে...'
              : 'Adding Moderator...'
            : lang === 'bn'
              ? '+ মডারেটর এক্সেস তৈরি করুন'
              : '+ Create Moderator Access'}
        </button>
      </form>

      {/* Right Column: Owner + Moderators Team Directory */}
      <div className="lg:col-span-7 space-y-4">
        {/* Owner Permanent Card */}
        <div className="bg-[#111827] text-white rounded-xl border border-[#111827] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F97316] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-extrabold truncate">
                  {lang === 'bn' ? 'স্টোর মালিক (সুপার অ্যাডমিন)' : 'Store Owner (Super Admin)'}
                </p>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-orange-300">
                  {lang === 'bn' ? 'স্থায়ী' : 'Permanent'}
                </span>
              </div>
              <p className="text-xs text-gray-300 font-mono truncate mt-0.5">
                {AUTHORIZED_ADMIN_EMAIL}
              </p>
            </div>
          </div>
          <p className="text-xs text-gray-300 font-semibold">
            {lang === 'bn'
              ? 'সব সেকশন + মডারেটর কন্ট্রোল'
              : 'All Sections + Team Control'}
          </p>
        </div>

        {/* Active Moderators List */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#F97316]" />
                {lang === 'bn' ? 'মডারেটর তালিকা' : 'Active Moderators & Team'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
                {lang === 'bn'
                  ? `মোট ${toLocalizedDigits(moderators.length, lang)} জন · সক্রিয় ${toLocalizedDigits(activeCount, lang)} জন`
                  : `${moderators.length} total · ${activeCount} active`}
              </p>
            </div>
          </div>

          {moderators.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-500">
              {lang === 'bn'
                ? 'এখনও কোনো মডারেটর যোগ করা হয়নি। বামের ফর্ম থেকে আপনার টিম মেম্বার যোগ করুন।'
                : 'No moderators added yet. Use the form on the left to grant access to your team.'}
            </div>
          ) : (
            <div className="divide-y divide-gray-100 mt-2">
              {moderators.map((mod) => {
                const isBusy = busyId === mod.id;
                const IdentIcon =
                  mod.identifierKind === 'email'
                    ? Mail
                    : mod.identifierKind === 'phone'
                      ? Phone
                      : User;

                return (
                  <div key={mod.id} className="py-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-[#111827]">{mod.fullName}</p>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                            {mod.roleLabel}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded ${
                              mod.active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {mod.active
                              ? lang === 'bn'
                                ? 'সক্রিয়'
                                : 'Active'
                              : lang === 'bn'
                                ? 'স্থগিত'
                                : 'Paused'}
                          </span>
                        </div>

                        <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-1 font-mono">
                          <IdentIcon className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span>{mod.identifier}</span>
                          <span className="text-gray-300">·</span>
                          <span className="font-sans text-[11px] text-gray-500">
                            {mod.identifierKind === 'email' && !mod.hasPassword
                              ? lang === 'bn'
                                ? 'Google লগইন'
                                : 'Google Sign-In'
                              : mod.identifierKind === 'email' && mod.hasPassword
                                ? lang === 'bn'
                                  ? 'Google + পাসওয়ার্ড'
                                  : 'Google + Password'
                                : lang === 'bn'
                                  ? 'পাসওয়ার্ড লগইন'
                                  : 'Password Login'}
                          </span>
                        </p>
                      </div>

                      {/* Row Action Controls */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(mod)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors disabled:opacity-50 ${
                            mod.active
                              ? 'border-gray-200 text-gray-700 hover:border-amber-400 hover:text-amber-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {mod.active ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" />
                              {lang === 'bn' ? 'বিরতি দিন' : 'Pause'}
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5" />
                              {lang === 'bn' ? 'চালু করুন' : 'Resume'}
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setResetPassId((prev) => (prev === mod.id ? null : mod.id));
                            setResetPassValue('');
                            setResetPassError('');
                          }}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:border-[#F97316] hover:text-[#EA580C] transition-colors"
                          aria-label={`Reset password for ${mod.fullName}`}
                          title={lang === 'bn' ? 'পাসওয়ার্ড পরিবর্তন' : 'Set / Reset Password'}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>

                        {confirmDeleteId === mod.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(mod.id)}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-bold"
                            >
                              {lang === 'bn' ? 'মুছুন' : 'Remove'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-gray-200 text-gray-600 text-[11px] font-semibold"
                            >
                              {lang === 'bn' ? 'না' : 'No'}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(mod.id)}
                            className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                            aria-label={`Remove ${mod.fullName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Live Permission Toggles */}
                    <div className="flex flex-wrap items-center gap-2">
                      {PERMISSION_META.map((perm) => {
                        const enabled = mod.permissions[perm.key];
                        const activePermCount =
                          Number(mod.permissions.manageOrders) +
                          Number(mod.permissions.manageProducts) +
                          Number(mod.permissions.viewFinance);
                        const cannotDisableLast = enabled && activePermCount <= 1;

                        return (
                          <button
                            key={perm.key}
                            type="button"
                            disabled={isBusy || cannotDisableLast}
                            onClick={() => void handleToggleExistingPerm(mod, perm.key)}
                            aria-pressed={enabled}
                            title={
                              cannotDisableLast
                                ? lang === 'bn'
                                  ? 'কমপক্ষে ১টি পারমিশন চালু থাকতে হবে'
                                  : 'At least 1 permission must remain active'
                                : undefined
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold transition-colors disabled:opacity-60 ${
                              enabled
                                ? 'border-[#111827] bg-[#111827] text-white'
                                : 'border-gray-200 bg-[#F8FAFC] text-gray-500 hover:border-gray-300 hover:text-gray-700'
                            }`}
                          >
                            {enabled && <Check className="w-3 h-3 text-[#F97316]" />}
                            {perm[lang]}
                          </button>
                        );
                      })}
                    </div>

                    {/* Inline Password Reset Panel */}
                    {resetPassId === mod.id && (
                      <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFC] border border-gray-200 rounded-lg p-2.5">
                        <input
                          type="password"
                          value={resetPassValue}
                          onChange={(e) => setResetPassValue(e.target.value)}
                          placeholder={
                            lang === 'bn' ? 'নতুন পাসওয়ার্ড (৬+ অক্ষর)' : 'New password (min 6 chars)'
                          }
                          aria-label={`New password for ${mod.fullName}`}
                          className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-md border border-gray-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveNewPassword(mod.id)}
                          className="px-3 py-1.5 rounded-md bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold"
                        >
                          {lang === 'bn' ? 'সেভ করুন' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetPassId(null);
                            setResetPassValue('');
                            setResetPassError('');
                          }}
                          className="px-2.5 py-1.5 rounded-md border border-gray-200 text-xs font-semibold text-gray-600"
                        >
                          {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                        </button>
                        {resetPassError && (
                          <p className="w-full text-[11px] font-semibold text-red-600">
                            {resetPassError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
