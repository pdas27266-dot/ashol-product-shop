import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Phone, User as UserIcon, X } from 'lucide-react';
import type { Language } from '../types/store';
import type { StoreTranslations } from '../data/translations';
import { BRAND_LOGO_URL } from '../utils/commerce';
import {
  type AuthValidationErrors,
  validateLoginForm,
  validateRegisterForm,
} from '../utils/auth';

export type AuthModalMode = 'login' | 'register';

interface AuthModalProps {
  open: boolean;
  initialMode: AuthModalMode;
  lang: Language;
  t: StoreTranslations;
  googleLoading: boolean;
  serverError: string | null;
  onClose: () => void;
  onLoginSubmit: (identifier: string, password: string) => Promise<void>;
  onRegisterSubmit: (fullName: string, identifier: string, password: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onClearError: () => void;
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthModal(props: AuthModalProps) {
  if (!props.open) return null;
  return <AuthModalDialog key={props.initialMode} {...props} />;
}

function AuthModalDialog({
  initialMode,
  lang,
  t,
  googleLoading,
  serverError,
  onClose,
  onLoginSubmit,
  onRegisterSubmit,
  onGoogleSignIn,
  onClearError,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<AuthValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    onClearError();
  }, [onClearError]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setErrors({});
    setShowPassword(false);
    setShowConfirmPassword(false);
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();

    if (mode === 'register') {
      const nextErrors = validateRegisterForm(
        { fullName, identifier, password, confirmPassword },
        lang
      );
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) return;

      setSubmitting(true);
      try {
        await onRegisterSubmit(fullName.trim(), identifier.trim(), password);
      } finally {
        setSubmitting(false);
      }
    } else {
      const nextErrors = validateLoginForm({ identifier, password }, lang);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) return;

      setSubmitting(true);
      try {
        await onLoginSubmit(identifier.trim(), password);
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/65 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[94vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="relative px-6 pt-5 pb-4 border-b border-slate-100 text-center shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.authCloseModal}
            className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#111827] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <img
            src={BRAND_LOGO_URL}
            alt="Ashol Product Shop official logo"
            referrerPolicy="no-referrer"
            className="w-14 h-14 mx-auto rounded-full bg-white border border-slate-200 object-contain shadow-xs"
          />

          <h2 id="auth-modal-title" className="text-lg font-extrabold text-[#111827] mt-2.5">
            {mode === 'login' ? t.authLoginHeading : t.authRegisterHeading}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.brandFull}</p>

          {/* Top Tab Switcher: Login | Register */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-4 grid grid-cols-2 p-1 rounded-xl bg-[#F8FAFC] border border-slate-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`min-h-[38px] py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#F97316] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              {t.loginBtn}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`min-h-[38px] py-2 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#F97316] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              {t.registerBtn}
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-4">
          {serverError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-bold text-[#111827] mb-1"
                >
                  {t.authFullNameLabel} *
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    maxLength={80}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    placeholder={t.authFullNamePlaceholder}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.fullName
                        ? 'border-red-500 focus:ring-red-100'
                        : 'border-slate-300 focus:border-[#F97316] focus:ring-orange-100'
                    }`}
                  />
                </div>
                {errors.fullName && (
                  <p className="text-xs text-red-600 mt-1 font-medium" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>
            )}

            {/* Username or Bangladesh Phone Number */}
            <div>
              <label
                htmlFor="auth-identifier"
                className="block text-xs font-bold text-[#111827] mb-1"
              >
                {mode === 'register'
                  ? t.authIdentifierRegisterLabel
                  : t.authIdentifierLoginLabel}{' '}
                *
              </label>
              <div className="relative">
                <Phone
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-identifier"
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (errors.identifier)
                      setErrors((prev) => ({ ...prev, identifier: undefined }));
                  }}
                  placeholder={t.authIdentifierPlaceholder}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.identifier
                      ? 'border-red-500 focus:ring-red-100'
                      : 'border-slate-300 focus:border-[#F97316] focus:ring-orange-100'
                  }`}
                />
              </div>
              {errors.identifier && (
                <p className="text-xs text-red-600 mt-1 font-medium" role="alert">
                  {errors.identifier}
                </p>
              )}
            </div>

            {/* Password with Show/Hide Eye Toggle */}
            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-bold text-[#111827] mb-1"
              >
                {t.authPasswordLabel} *
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={100}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder={t.authPasswordPlaceholder}
                  className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
                    errors.password
                      ? 'border-red-500 focus:ring-red-100'
                      : 'border-slate-300 focus:border-[#F97316] focus:ring-orange-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#111827] hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 mt-1 font-medium" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password (Register only) */}
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-bold text-[#111827] mb-1"
                >
                  {t.authConfirmPasswordLabel} *
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    maxLength={100}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errors.confirmPassword) {
                        setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                      }
                    }}
                    placeholder={t.authConfirmPasswordPlaceholder}
                    className={`w-full pl-10 pr-11 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.confirmPassword
                        ? 'border-red-500 focus:ring-red-100'
                        : 'border-slate-300 focus:border-[#F97316] focus:ring-orange-100'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? t.authHideConfirmPassword : t.authShowConfirmPassword
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#111827] hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-red-600 mt-1 font-medium" role="alert">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            )}

            {/* Primary Orange Submit Button */}
            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full min-h-[46px] mt-1 py-3 px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.99] disabled:opacity-60 text-white text-sm font-extrabold shadow-sm transition-all cursor-pointer"
            >
              {submitting
                ? mode === 'register'
                  ? t.authCreatingAccount
                  : t.authLoggingIn
                : mode === 'register'
                  ? t.authCreateAccountBtn
                  : t.loginBtn}
            </button>
          </form>

          {/* Clean OR Divider */}
          <div className="relative flex items-center py-1" aria-hidden="true">
            <div className="flex-1 border-t border-slate-200" />
            <span className="px-3 text-xs font-bold text-slate-400 tracking-wider">
              {t.authOrDivider}
            </span>
            <div className="flex-1 border-t border-slate-200" />
          </div>

          {/* Separate Google Sign-In Option */}
          <button
            type="button"
            disabled={googleLoading || submitting}
            onClick={onGoogleSignIn}
            className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 active:scale-[0.99] border border-slate-300 text-[#111827] text-sm font-bold inline-flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 cursor-pointer"
          >
            <GoogleIcon />
            <span>{googleLoading ? t.signingIn : t.authContinueGoogle}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
