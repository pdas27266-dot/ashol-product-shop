import type { Language } from '../types/store';
import { isValidBangladeshPhone, normalizeBangladeshPhone } from './commerce';
import { isAuthorizedAdminEmail } from './admin';

export const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,30}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface RegisterFormInput {
  fullName: string;
  identifier: string;
  password: string;
  confirmPassword: string;
}

export interface LoginFormInput {
  identifier: string;
  password: string;
}

export interface AuthValidationErrors {
  fullName?: string;
  identifier?: string;
  password?: string;
  confirmPassword?: string;
}

export interface NormalizedIdentifier {
  key: string;
  display: string;
  kind: 'phone' | 'username' | 'email';
  syntheticEmail: string;
}

/**
 * Normalizes a Username, Bangladesh Phone Number, or Email into a canonical lookup key.
 */
export function normalizeAuthIdentifier(
  raw: string,
  options?: { allowEmail?: boolean }
): NormalizedIdentifier | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const digitsOrPhone = trimmed.replace(/[\s\-()]/g, '');
  if (/^(?:\+?88)?01\d+$/.test(digitsOrPhone)) {
    if (!isValidBangladeshPhone(digitsOrPhone)) {
      return null;
    }
    const phone = normalizeBangladeshPhone(digitsOrPhone);
    return {
      key: `phone:${phone}`,
      display: phone,
      kind: 'phone',
      syntheticEmail: `${phone}@asholproduct.local`,
    };
  }

  const lower = trimmed.toLowerCase();
  if (options?.allowEmail && EMAIL_REGEX.test(lower) && lower.length <= 120) {
    return {
      key: `email:${lower}`,
      display: lower,
      kind: 'email',
      syntheticEmail: lower,
    };
  }

  if (!USERNAME_REGEX.test(lower)) {
    return null;
  }

  return {
    key: `user:${lower}`,
    display: lower,
    kind: 'username',
    syntheticEmail: `${lower}@asholproduct.local`,
  };
}

export function validateRegisterForm(
  input: RegisterFormInput,
  lang: Language
): AuthValidationErrors {
  const errors: AuthValidationErrors = {};
  const name = input.fullName.trim();

  if (name.length < 2 || name.length > 80) {
    errors.fullName =
      lang === 'bn'
        ? 'অনুগ্রহ করে আপনার পুরো নাম লিখুন (কমপক্ষে ২ অক্ষর)।'
        : 'Please enter your full name (at least 2 characters).';
  }

  if (isAuthorizedAdminEmail(input.identifier)) {
    errors.identifier =
      lang === 'bn'
        ? 'এই ইমেইলটি সংরক্ষিত। গুগল দিয়ে সাইন ইন করুন।'
        : 'This email is reserved. Please sign in using Continue with Google.';
  } else if (!normalizeAuthIdentifier(input.identifier)) {
    errors.identifier =
      lang === 'bn'
        ? 'সঠিক ইউজারনেম (৩–৩০ অক্ষর) অথবা ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
        : 'Enter a valid username (3–30 chars) or Bangladesh phone number (e.g. 017XXXXXXXX).';
  }

  if (input.password.length < 6 || input.password.length > 100) {
    errors.password =
      lang === 'bn'
        ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
        : 'Password must be at least 6 characters long.';
  }

  if (input.confirmPassword !== input.password) {
    errors.confirmPassword =
      lang === 'bn'
        ? 'পাসওয়ার্ড দুটি মিলছে না। আবার যাচাই করুন।'
        : 'Passwords do not match.';
  }

  return errors;
}

export function validateLoginForm(
  input: LoginFormInput,
  lang: Language
): AuthValidationErrors {
  const errors: AuthValidationErrors = {};

  if (!normalizeAuthIdentifier(input.identifier, { allowEmail: true })) {
    errors.identifier =
      lang === 'bn'
        ? 'সঠিক ইউজারনেম, ইমেইল অথবা বাংলাদেশি মোবাইল নম্বর লিখুন।'
        : 'Enter a valid username, email, or Bangladesh phone number.';
  }

  if (input.password.length < 1) {
    errors.password =
      lang === 'bn'
        ? 'অনুগ্রহ করে আপনার পাসওয়ার্ড লিখুন।'
        : 'Please enter your password.';
  }

  return errors;
}
