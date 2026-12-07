import { useEffect, useState } from 'react';
import { Dumbbell, Globe, GraduationCap, Lock, Mail, Moon, Phone, RefreshCw, Shield, ShieldCheck, Smartphone, Sun, WifiOff } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import {
  normalizePhoneE164,
  resendSignupConfirmation,
  sendEmailOtp,
  sendPhoneOtp,
  signInWithEmail,
  signInWithOAuth,
  signUpWithEmail,
  verifyEmailOtp,
  verifyPhoneOtp,
} from '@/services/authService';
import { isSupabaseConfigured } from '@/services/supabaseClient';
import { useAppStore } from '@/stores/useAppStore';
import type { UserRole } from '@/types';

const COUNTRY_CODES = [
  { code: '+20', label: 'EG +20' },
  { code: '+966', label: 'SA +966' },
  { code: '+971', label: 'AE +971' },
  { code: '+965', label: 'KW +965' },
  { code: '+1', label: 'US +1' },
];

export function AuthPage() {
  const { t } = useI18n();
  const darkTheme = useAppStore((s) => s.profile.darkTheme);
  const toggleLang = useAppStore((s) => s.toggleLang);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setAuthenticatedUser = useAppStore((s) => s.setAuthenticatedUser);
  const setOfflineGuestMode = useAppStore((s) => s.setOfflineGuestMode);
  const showToast = useAppStore((s) => s.showToast);

  const [mode, setMode] = useState<'signin' | 'signup' | 'phone'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('trainee');

  const [pendingEmailConfirm, setPendingEmailConfirm] = useState<string | null>(null);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');

  const [countryCode, setCountryCode] = useState('+20');
  const [phoneInput, setPhoneInput] = useState('');
  const [sentPhoneE164, setSentPhoneE164] = useState<string | null>(null);
  const [smsCode, setSmsCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      if (mode === 'signin') {
        if (emailOtpSent) {
          if (!emailOtpCode.trim()) return;
          const user = await verifyEmailOtp(email.trim(), emailOtpCode.trim());
          await setAuthenticatedUser(user);
          return;
        }
        if (!password.trim()) return;
        const user = await signInWithEmail(email.trim(), password);
        await setAuthenticatedUser(user);
      } else if (mode === 'signup') {
        if (!password.trim()) return;
        const res = await signUpWithEmail(
          email.trim(),
          password,
          fullName.trim() || email.split('@')[0],
          role
        );
        if (res.needsConfirmation) {
          setPendingEmailConfirm(email.trim());
          showToast(t.auth.checkEmailToast);
        } else if (res.user) {
          await setAuthenticatedUser(res.user);
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.authError);
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmailOtp = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try {
      await sendEmailOtp(email.trim(), fullName.trim() || undefined, role);
      setEmailOtpSent(true);
      setResendCooldown(60);
      showToast(t.auth.emailOtpSentToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.authError);
    } finally {
      setLoading(false);
    }
  };

  const handleResendSignupEmail = async () => {
    if (!pendingEmailConfirm) return;
    setLoading(true);
    try {
      await resendSignupConfirmation(pendingEmailConfirm);
      setResendCooldown(60);
      showToast(t.auth.emailOtpSentToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.authError);
    } finally {
      setLoading(false);
    }
  };

  const handleSendSmsOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const normalized = normalizePhoneE164(phoneInput, countryCode);
      await sendPhoneOtp(normalized, role);
      setSentPhoneE164(normalized);
      setResendCooldown(60);
      showToast(t.auth.smsSentToast);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.authError);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySmsOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sentPhoneE164 || !smsCode.trim()) return;
    setLoading(true);
    try {
      const user = await verifyPhoneOtp(sentPhoneE164, smsCode);
      await setAuthenticatedUser(user);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.authError);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setLoading(true);
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.authError);
      setLoading(false);
    }
  };

  return (
    <div className="app-shell" style={{ maxWidth: 500, paddingTop: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="brand">
          <div className="brand-logo">A</div>
          <div>
            <div className="brand-title">{t.appName}</div>
            <div className="brand-sub">{t.subBanner}</div>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="icon-btn" onClick={toggleLang}>
            <Globe size={14} />
            <span>{t.langToggle}</span>
          </button>
          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Theme">
            {darkTheme ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>

      <div className="card">
        <h2 style={{ margin: '0 0 6px 0', fontSize: 18 }}>{t.auth.title}</h2>
        <p className="muted" style={{ margin: '0 0 14px 0' }}>
          {t.auth.subtitle}
        </p>

        <div className="chip-row" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`chip ${mode === 'signin' ? 'active' : ''}`}
            onClick={() => {
              setMode('signin');
              setEmailOtpSent(false);
            }}
          >
            {t.auth.signInTab}
          </button>
          <button
            type="button"
            className={`chip ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setMode('signup');
              setEmailOtpSent(false);
            }}
          >
            {t.auth.signUpTab}
          </button>
          <button
            type="button"
            className={`chip ${mode === 'phone' ? 'active' : ''}`}
            onClick={() => setMode('phone')}
          >
            <Smartphone size={14} />
            <span>{t.auth.phoneTab}</span>
          </button>
        </div>

        {mode === 'phone' ? (
          <div>
            <label className="field-label">{t.auth.roleLbl}</label>
            <div className="chip-row" style={{ marginBottom: 10 }}>
              <button
                type="button"
                className={`chip ${role === 'trainee' ? 'active' : ''}`}
                onClick={() => setRole('trainee')}
              >
                <Dumbbell size={14} />
                <span>{t.auth.roleTrainee}</span>
              </button>
              <button
                type="button"
                className={`chip ${role === 'coach' ? 'active' : ''}`}
                onClick={() => setRole('coach')}
              >
                <GraduationCap size={14} />
                <span>{t.auth.roleCoach}</span>
              </button>
            </div>

            {!sentPhoneE164 ? (
              <form onSubmit={handleSendSmsOtp}>
                <div className="grid-2" style={{ gap: 8, marginBottom: 10 }}>
                  <div>
                    <label className="field-label">{t.auth.countryLbl}</label>
                    <select
                      className="input"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">{t.auth.phoneLbl}</label>
                    <input
                      className="input"
                      type="tel"
                      dir="ltr"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="01012345678"
                      required
                    />
                  </div>
                </div>

                <p className="muted" style={{ fontSize: 11, margin: '0 0 10px 0' }}>
                  {t.auth.phoneProviderHint}
                </p>

                <button
                  type="submit"
                  className="btn btn-emerald"
                  disabled={loading || !isSupabaseConfigured}
                  style={{ width: '100%' }}
                >
                  <Phone size={16} />
                  <span>{t.auth.sendSmsBtn}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifySmsOtp}>
                <div className="stat-box" style={{ marginBottom: 10 }}>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {t.auth.smsSentToast}
                  </div>
                  <strong dir="ltr">{sentPhoneE164}</strong>
                </div>

                <label className="field-label">{t.auth.otpLbl}</label>
                <input
                  className="input"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={6}
                  value={smsCode}
                  onChange={(e) => setSmsCode(e.target.value)}
                  placeholder="123456"
                  required
                  style={{ textAlign: 'center', fontSize: 18, letterSpacing: 4 }}
                />

                <button
                  type="submit"
                  className="btn btn-emerald"
                  disabled={loading || !isSupabaseConfigured}
                  style={{ width: '100%', marginTop: 10 }}
                >
                  <ShieldCheck size={16} />
                  <span>{t.auth.verifySmsBtn}</span>
                </button>

                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    disabled={loading || resendCooldown > 0}
                    onClick={() => void handleSendSmsOtp()}
                  >
                    <RefreshCw size={13} />
                    <span>
                      {resendCooldown > 0
                        ? `${t.auth.resendIn} ${resendCooldown}s`
                        : t.auth.sendSmsBtn}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setSentPhoneE164(null);
                      setSmsCode('');
                    }}
                  >
                    {t.auth.changePhoneBtn}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <>
                <label className="field-label">{t.auth.fullNameLbl}</label>
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  style={{ marginBottom: 8 }}
                />

                <label className="field-label">{t.auth.roleLbl}</label>
                <div className="chip-row" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`chip ${role === 'trainee' ? 'active' : ''}`}
                    onClick={() => setRole('trainee')}
                  >
                    <Dumbbell size={14} />
                    <span>{t.auth.roleTrainee}</span>
                  </button>
                  <button
                    type="button"
                    className={`chip ${role === 'coach' ? 'active' : ''}`}
                    onClick={() => setRole('coach')}
                  >
                    <GraduationCap size={14} />
                    <span>{t.auth.roleCoach}</span>
                  </button>
                </div>
              </>
            )}

            <label className="field-label">{t.auth.emailLbl}</label>
            <div style={{ position: 'relative', marginBottom: 8 }}>
              <input
                className="input"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                required
              />
            </div>

            {!emailOtpSent ? (
              <>
                <label className="field-label">{t.auth.passwordLbl}</label>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </>
            ) : (
              <>
                <label className="field-label">{t.auth.otpLbl}</label>
                <input
                  className="input"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={6}
                  value={emailOtpCode}
                  onChange={(e) => setEmailOtpCode(e.target.value)}
                  placeholder="123456"
                  required
                  style={{ textAlign: 'center', fontSize: 18, letterSpacing: 4 }}
                />
              </>
            )}

            <button
              type="submit"
              className="btn"
              disabled={loading || !isSupabaseConfigured}
              style={{ width: '100%', marginTop: 12 }}
            >
              {emailOtpSent ? (
                <ShieldCheck size={16} />
              ) : mode === 'signin' ? (
                <Mail size={16} />
              ) : (
                <Lock size={16} />
              )}
              <span>
                {emailOtpSent
                  ? t.auth.verifyEmailOtpBtn
                  : mode === 'signin'
                    ? t.auth.signInBtn
                    : t.auth.signUpBtn}
              </span>
            </button>

            {mode === 'signin' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', marginTop: 8 }}
                disabled={loading || !isSupabaseConfigured || !email.trim() || resendCooldown > 0}
                onClick={() => void handleSendEmailOtp()}
              >
                <Mail size={14} />
                <span>
                  {resendCooldown > 0
                    ? `${t.auth.resendIn} ${resendCooldown}s`
                    : t.auth.sendEmailOtpBtn}
                </span>
              </button>
            )}

            {pendingEmailConfirm && mode === 'signup' && (
              <div className="stat-box" style={{ marginTop: 10 }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                  {t.auth.checkEmailToast}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ width: '100%' }}
                  disabled={loading || resendCooldown > 0}
                  onClick={() => void handleResendSignupEmail()}
                >
                  <RefreshCw size={13} />
                  <span>
                    {resendCooldown > 0
                      ? `${t.auth.resendIn} ${resendCooldown}s`
                      : t.auth.resendEmailBtn}
                  </span>
                </button>
              </div>
            )}
          </form>
        )}

        <div style={{ textAlign: 'center', margin: '14px 0 8px 0' }} className="muted">
          {t.auth.orContinueWith}
        </div>

        <div className="grid-2">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading || !isSupabaseConfigured}
            onClick={() => void handleOAuth('google')}
          >
            <Globe size={15} />
            <span>{t.auth.googleBtn}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={loading || !isSupabaseConfigured}
            onClick={() => void handleOAuth('apple')}
          >
            <Shield size={15} />
            <span>{t.auth.appleBtn}</span>
          </button>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--outline)', margin: '14px 0' }} />

        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%' }}
          onClick={setOfflineGuestMode}
        >
          <WifiOff size={15} />
          <span>{t.auth.offlineBtn}</span>
        </button>
      </div>
    </div>
  );
}
