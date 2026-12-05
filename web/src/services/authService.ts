import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';
import type { AuthUser, UserRole } from '@/types';

export function mapSupabaseUser(user: User | null): AuthUser | null {
  if (!user) return null;
  const metaRole = user.user_metadata?.role;
  const role: UserRole = metaRole === 'coach' ? 'coach' : 'trainee';
  return {
    id: user.id,
    email: user.email ?? '',
    phone: user.phone ?? '',
    role,
    provider: user.app_metadata?.provider,
  };
}

export function normalizePhoneE164(raw: string, countryCode = '+20'): string {
  const cleaned = raw.replace(/[\s\-()]/g, '').trim();
  if (!cleaned) throw new Error('Please enter a valid mobile number.');
  let e164 = '';
  if (cleaned.startsWith('+')) {
    e164 = '+' + cleaned.slice(1).replace(/\D/g, '');
  } else if (cleaned.startsWith('00')) {
    e164 = '+' + cleaned.slice(2).replace(/\D/g, '');
  } else {
    const digits = cleaned.replace(/\D/g, '');
    const codeDigits = countryCode.replace(/\D/g, '') || '20';
    if (digits.startsWith(codeDigits) && digits.length >= 10) {
      e164 = '+' + digits;
    } else if (digits.startsWith('0')) {
      e164 = '+' + codeDigits + digits.slice(1);
    } else {
      e164 = '+' + codeDigits + digits;
    }
  }
  if (!/^\+[1-9]\d{7,14}$/.test(e164)) {
    throw new Error('Invalid phone number format. Example: +201012345678');
  }
  return e164;
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Unable to load user profile.');
  return mapped;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string,
  role: UserRole
): Promise<{ user: AuthUser | null; needsConfirmation: boolean }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: window.location.origin,
      data: {
        full_name: fullName,
        role,
      },
    },
  });
  if (error) throw error;
  return {
    user: mapSupabaseUser(data.user),
    needsConfirmation: !data.session,
  };
}

export async function resendSignupConfirmation(email: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
}

export async function sendEmailOtp(
  email: string,
  fullName?: string,
  role?: UserRole
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      shouldCreateUser: true,
      emailRedirectTo: window.location.origin,
      data: {
        ...(fullName ? { full_name: fullName } : {}),
        ...(role ? { role } : {}),
      },
    },
  });
  if (error) throw error;
}

export async function verifyEmailOtp(email: string, token: string): Promise<AuthUser> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'email',
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Unable to verify email code.');
  return mapped;
}

export async function sendPhoneOtp(
  phoneE164: string,
  role?: UserRole
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.signInWithOtp({
    phone: phoneE164,
    options: {
      channel: 'sms',
      shouldCreateUser: true,
      data: role ? { role } : undefined,
    },
  });
  if (error) throw error;
}

export async function verifyPhoneOtp(phoneE164: string, token: string): Promise<AuthUser> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.auth.verifyOtp({
    phone: phoneE164,
    token: token.trim(),
    type: 'sms',
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Unable to verify SMS code.');
  return mapped;
}

export async function signInWithOAuth(provider: 'google' | 'apple'): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: window.location.origin,
      ...(provider === 'google'
        ? { queryParams: { access_type: 'offline', prompt: 'select_account' } }
        : {}),
    },
  });
  if (error) throw error;
}

export async function signOutUser(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
