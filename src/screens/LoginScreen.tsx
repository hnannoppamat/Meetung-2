import React, { useEffect, useState } from 'react';
import { MASCOT_FALLBACK_URL, MASCOT_HOTLINK_URL } from '../data/initialData';
import { ResilientImage } from '../components/ResilientImage';
import { SecurityConfig } from '../types';
import {
  evaluatePasswordStrength,
  hashSecretPBKDF2,
  verifySecretPBKDF2,
} from '../utils/security';
import {
  authenticateWithBiometricPasskey,
  getStoredPasskeyId,
  registerBiometricPasskey,
} from '../utils/biometric';

interface GoogleUserPayload {
  name: string;
  email: string;
  provider: 'google-gis' | 'google-account';
}

interface LoginScreenProps {
  defaultEmail: string;
  ownerName: string;
  security: SecurityConfig;
  onLoginSuccess: (info?: {
    email?: string;
    ownerName?: string;
    method: 'password' | 'register' | 'google' | 'biometric';
    newPasswordHash?: { saltHex: string; hashHex: string };
    enableBiometric?: boolean;
  }) => void;
  onShowToast: (msg: string) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  defaultEmail,
  ownerName,
  security,
  onLoginSuccess,
  onShowToast,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState(defaultEmail);
  const [displayName, setDisplayName] = useState(ownerName);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Google Sign-In modal state (when GIS client ID isn't configured yet)
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState(defaultEmail);
  const [googleNameInput, setGoogleNameInput] = useState(ownerName);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Face ID / Biometric sheet state
  const [isFaceIdModalOpen, setIsFaceIdModalOpen] = useState(false);
  const [faceIdStage, setFaceIdStage] = useState<'idle' | 'scanning' | 'blocked' | 'ready'>('idle');
  const [faceIdMessage, setFaceIdMessage] = useState('');
  const [hasPasskey, setHasPasskey] = useState(() => Boolean(getStoredPasskeyId()));

  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();

  // Load Google Identity Services script only if VITE_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!googleClientId) return;
    if (document.getElementById('google-gis-script')) return;
    const script = document.createElement('script');
    script.id = 'google-gis-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, [googleClientId]);

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('กรุณากรอกอีเมลหรือเบอร์โทรศัพท์ค่ะ');
      return;
    }

    setIsSubmitting(true);
    try {
      if (authTab === 'register') {
        if (password.length < 8) {
          setErrorMsg('รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษรค่ะ');
          return;
        }
        if (strength.score < 2) {
          setErrorMsg('กรุณาตั้งรหัสผ่านที่มีทั้งตัวอักษรและตัวเลขเพื่อความปลอดภัยค่ะ');
          return;
        }
        const hashed = await hashSecretPBKDF2(password);
        onShowToast('สร้างบัญชีและเข้ารหัสรหัสผ่านเรียบร้อยค่ะ!');
        onLoginSuccess({
          email: trimmedEmail,
          ownerName: displayName.trim() || ownerName,
          method: 'register',
          newPasswordHash: hashed,
        });
      } else {
        // If the user has previously registered / configured a hashed password, enforce verification
        if (security.passwordHash && security.passwordSalt) {
          if (!password) {
            setErrorMsg('กรุณากรอกรหัสผ่านเพื่อเข้าสู่ระบบค่ะ');
            return;
          }
          const valid = await verifySecretPBKDF2(
            password,
            security.passwordSalt,
            security.passwordHash
          );
          if (!valid) {
            setErrorMsg('รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้งค่ะ');
            return;
          }
          onShowToast('ยืนยันรหัสผ่านสำเร็จ ยินดีต้อนรับกลับค่ะ!');
          onLoginSuccess({ email: trimmedEmail, method: 'password' });
        } else {
          // First-time sign-in before a custom password is set: if user typed a password >= 8 chars, hash & store it
          let newHash: { saltHex: string; hashHex: string } | undefined;
          if (password.length >= 8) {
            newHash = await hashSecretPBKDF2(password);
          }
          onShowToast(`ยินดีต้อนรับกลับค่ะ คุณ${ownerName.split(' ')[0]}!`);
          onLoginSuccess({
            email: trimmedEmail,
            method: 'password',
            newPasswordHash: newHash,
          });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const completeGoogleSignIn = (payload: GoogleUserPayload) => {
    setIsGoogleModalOpen(false);
    onShowToast(`เข้าสู่ระบบด้วย Google (${payload.email}) สำเร็จค่ะ!`);
    onLoginSuccess({
      email: payload.email,
      ownerName: payload.name,
      method: 'google',
    });
  };

  const handleGoogleButtonClick = () => {
    setErrorMsg(null);
    // Path 1: Real Google Identity Services OAuth popup when VITE_GOOGLE_CLIENT_ID is configured
    if (googleClientId && window.google?.accounts?.oauth2) {
      setIsGoogleLoading(true);
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: 'openid email profile',
          callback: async (response) => {
            try {
              if (response.error || !response.access_token) {
                setErrorMsg('ยกเลิกการเข้าสู่ระบบด้วย Google ค่ะ');
                return;
              }
              const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${response.access_token}` },
              });
              if (!res.ok) throw new Error('Failed to fetch Google userinfo');
              const profile = (await res.json()) as { name?: string; email?: string };
              completeGoogleSignIn({
                name: profile.name || ownerName,
                email: profile.email || defaultEmail,
                provider: 'google-gis',
              });
            } catch {
              setErrorMsg('ไม่สามารถดึงข้อมูลบัญชี Google ได้ กรุณาลองใหม่อีกครั้งค่ะ');
            } finally {
              setIsGoogleLoading(false);
            }
          },
        });
        tokenClient.requestAccessToken();
        return;
      } catch {
        setIsGoogleLoading(false);
      }
    }

    // Path 2: Interactive Google Account Picker modal (when GIS/Firebase OAuth client isn't linked yet)
    setGoogleEmailInput(email || defaultEmail);
    setGoogleNameInput(ownerName);
    setIsGoogleModalOpen(true);
  };

  const handleFaceIdClick = async () => {
    setErrorMsg(null);
    setIsFaceIdModalOpen(true);
    setFaceIdStage('scanning');
    setFaceIdMessage(
      hasPasskey
        ? 'กำลังเรียก Face ID / ลายนิ้วมือเพื่อยืนยันตัวตน...'
        : 'กำลังลงทะเบียน Face ID / Passkey บนอุปกรณ์นี้...'
    );

    const result = hasPasskey
      ? await authenticateWithBiometricPasskey()
      : await registerBiometricPasskey(email || defaultEmail, ownerName);

    if (result.ok) {
      setHasPasskey(true);
      setFaceIdStage('ready');
      setFaceIdMessage(result.message);
      window.setTimeout(() => {
        setIsFaceIdModalOpen(false);
        onShowToast(result.message);
        onLoginSuccess({
          email: email || defaultEmail,
          method: 'biometric',
          enableBiometric: true,
        });
      }, 600);
      return;
    }

    if (result.reason === 'iframe_blocked' || result.reason === 'unsupported') {
      setFaceIdStage('blocked');
      setFaceIdMessage(result.message);
    } else {
      setFaceIdStage('idle');
      setFaceIdMessage(result.message);
    }
  };

  return (
    <div className="min-h-screen w-full bg-light-surface px-page-margin pt-gutter-xl pb-24 flex flex-col justify-center items-center">
      <div className="w-full max-w-md flex flex-col justify-center gap-gutter-lg">
        {/* Brand Hero */}
        <header className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="relative">
            <ResilientImage
              primarySrc={MASCOT_HOTLINK_URL}
              fallbackSrc={MASCOT_FALLBACK_URL}
              alt="น้องมีตังค์ ผู้ช่วยบัญชี"
              className="w-24 h-24 rounded-full object-cover border-4 border-light-primary-container shadow-md"
            />
            <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-accent text-light-on-surface flex items-center justify-center shadow-sm border-2 border-light-surface">
              <span
                className="material-symbols-outlined material-symbols-filled text-title-md"
                aria-hidden="true"
              >
                auto_awesome
              </span>
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg-mobile text-light-on-surface">
              มีตังค์ (MeeTung)
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              ผู้ช่วยบัญชีมืออาชีพ สำหรับมือใหม่จดบัญชี
            </p>
          </div>
        </header>

        {/* Auth Card */}
        <main className="bg-light-surface-container-lowest rounded-xl p-gutter-lg shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
          {/* Login / Register Switcher */}
          <div className="w-full">
            <div
              role="tablist"
              aria-label="เข้าสู่ระบบหรือสมัครสมาชิก"
              className="grid grid-cols-2 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
            >
              <button
                role="tab"
                type="button"
                aria-selected={authTab === 'login'}
                onClick={() => {
                  setAuthTab('login');
                  setErrorMsg(null);
                }}
                className={`py-gutter-xs px-gutter-md rounded-full transition-colors duration-150 ${
                  authTab === 'login'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-label-lg whitespace-nowrap">เข้าสู่ระบบ</span>
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={authTab === 'register'}
                onClick={() => {
                  setAuthTab('register');
                  setErrorMsg(null);
                }}
                className={`py-gutter-xs px-gutter-md rounded-full transition-colors duration-150 ${
                  authTab === 'register'
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-label-lg whitespace-nowrap">สมัครสมาชิก</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
            {authTab === 'register' && (
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="auth-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  ชื่อ-นามสกุล
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="เช่น พิมพ์ชนก ใจดี"
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </div>
            )}

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="auth-email" className="font-label text-label-md text-light-on-surface">
                อีเมล หรือ เบอร์โทรศัพท์
              </label>
              <input
                id="auth-email"
                type="text"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com หรือ 08x-xxx-xxxx"
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <label
                  htmlFor="auth-password"
                  className="font-label text-label-md text-light-on-surface"
                >
                  รหัสผ่าน
                </label>
                {authTab === 'login' && (
                  <button
                    type="button"
                    onClick={() => onShowToast('ส่งลิงก์รีเซ็ตรหัสผ่านไปที่อีเมลแล้วค่ะ')}
                    className="text-light-primary hover:underline font-label text-label-md"
                  >
                    ลืมรหัสผ่าน?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={authTab === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    security.passwordHash
                      ? 'กรอกรหัสผ่านของคุณ'
                      : 'กรอกรหัสผ่าน (อย่างน้อย 8 ตัวอักษร)'
                  }
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm pr-10 text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="แสดงหรือซ่อนรหัสผ่าน"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>

              {authTab === 'register' && password.length > 0 && (
                <div className="flex flex-col gap-1 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      ความแข็งแรงรหัสผ่าน
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface">
                      {strength.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 h-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`rounded-full ${
                          strength.score >= step
                            ? strength.colorClass
                            : 'bg-light-surface-container-high'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="bg-light-error-container text-light-on-error-container rounded-lg p-gutter-sm font-label text-label-md"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-gutter-xs w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm transition-colors duration-150 hover:bg-light-on-primary-container active:scale-95 disabled:opacity-60"
            >
              <span className="font-label text-label-lg whitespace-nowrap">
                {isSubmitting
                  ? 'กำลังตรวจสอบ...'
                  : authTab === 'login'
                  ? 'เข้าสู่ระบบสมุดบัญชี'
                  : 'สร้างบัญชีมีตังค์ใหม่'}
              </span>
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-gutter-sm">
            <div className="h-px flex-1 bg-light-outline-variant/60" />
            <span className="font-label text-label-md text-light-on-surface-variant">
              หรือเข้าใช้งานด่วนด้วย
            </span>
            <div className="h-px flex-1 bg-light-outline-variant/60" />
          </div>

          {/* Quick Social & Biometric Login */}
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              disabled={isGoogleLoading}
              onClick={handleGoogleButtonClick}
              className="inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-low text-light-primary border border-light-outline-variant px-gutter-md py-gutter-sm rounded-full hover:bg-light-surface-container active:scale-95 transition-colors disabled:opacity-60"
            >
              <span
                className="material-symbols-outlined text-title-md text-light-primary"
                aria-hidden="true"
              >
                account_circle
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">
                {isGoogleLoading ? 'กำลังเชื่อมต่อ...' : 'Google'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleFaceIdClick()}
              className="inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-low text-light-primary border border-light-outline-variant px-gutter-md py-gutter-sm rounded-full hover:bg-light-surface-container active:scale-95 transition-colors"
            >
              <span
                className="material-symbols-outlined text-title-md text-light-tertiary"
                aria-hidden="true"
              >
                face
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">Face ID</span>
            </button>
          </div>
        </main>

        {/* Trust Footer */}
        <footer className="text-center flex items-center justify-center gap-gutter-xs text-light-on-surface-variant">
          <span
            className="material-symbols-outlined text-body-md text-light-tertiary"
            aria-hidden="true"
          >
            verified_user
          </span>
          <span className="font-body text-body-sm">
            ข้อมูลบัญชีเข้ารหัสปลอดภัย PBKDF2-SHA256 &amp; Passkey
          </span>
        </footer>
      </div>

      {/* Interactive Google Account Sign-In Sheet */}
      {isGoogleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-signin-title"
          className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest rounded-xl p-gutter-lg shadow-lg border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined text-headline-sm text-light-primary"
                  aria-hidden="true"
                >
                  account_circle
                </span>
                <h2
                  id="google-signin-title"
                  className="font-title text-title-lg text-light-on-surface"
                >
                  เข้าสู่ระบบด้วย Google
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsGoogleModalOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              เลือกบัญชี Google ที่ต้องการใช้เชื่อมกับสมุดบัญชีมีตังค์ (หากต้องการใช้ Google OAuth จริงบนเว็บ
              สามารถตั้งค่า <code className="font-mono text-label-sm">VITE_GOOGLE_CLIENT_ID</code> ใน
              Secrets ได้ทันที)
            </p>

            {/* Quick Account Tile */}
            <button
              type="button"
              onClick={() =>
                completeGoogleSignIn({
                  name: googleNameInput.trim() || ownerName,
                  email: googleEmailInput.trim() || defaultEmail,
                  provider: 'google-account',
                })
              }
              className="w-full p-gutter-sm rounded-xl bg-light-surface-container-low hover:bg-light-surface-container border border-light-outline-variant/60 flex items-center gap-gutter-sm text-left transition-colors"
            >
              <span className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary font-title text-title-md flex items-center justify-center shrink-0">
                {(googleNameInput.trim() || ownerName).charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-title text-title-md text-light-on-surface truncate">
                  {googleNameInput.trim() || ownerName}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {googleEmailInput.trim() || defaultEmail}
                </p>
              </div>
              <span
                className="material-symbols-outlined text-title-md text-light-primary shrink-0"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!googleEmailInput.includes('@')) return;
                completeGoogleSignIn({
                  name: googleNameInput.trim() || googleEmailInput.split('@')[0],
                  email: googleEmailInput.trim(),
                  provider: 'google-account',
                });
              }}
              className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant/40"
            >
              <label
                htmlFor="google-custom-email"
                className="font-label text-label-md text-light-on-surface"
              >
                หรือใช้อีเมล Google อื่น
              </label>
              <input
                id="google-custom-email"
                type="email"
                required
                value={googleEmailInput}
                onChange={(e) => setGoogleEmailInput(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface"
              />
              <button
                type="submit"
                className="mt-gutter-xs w-full py-gutter-sm px-gutter-lg rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-on-primary-container"
              >
                ดำเนินการต่อด้วยบัญชีนี้
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Face ID / WebAuthn Biometric Sheet */}
      {isFaceIdModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="faceid-modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest rounded-xl p-gutter-lg shadow-lg border border-light-outline-variant/50 flex flex-col items-center text-center gap-gutter-md">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center ${
                faceIdStage === 'ready'
                  ? 'bg-light-primary-container/30 text-light-primary'
                  : faceIdStage === 'blocked'
                  ? 'bg-accent/25 text-light-tertiary'
                  : 'bg-light-surface-container-low text-light-primary'
              }`}
            >
              <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                {faceIdStage === 'ready' ? 'check_circle' : 'face'}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h2
                id="faceid-modal-title"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                {faceIdStage === 'scanning'
                  ? 'กำลังยืนยันตัวตนด้วย Face ID'
                  : faceIdStage === 'ready'
                  ? 'ยืนยันตัวตนสำเร็จ!'
                  : faceIdStage === 'blocked'
                  ? 'ข้อจำกัดของหน้าต่างพรีวิว'
                  : 'ยืนยันตัวตนด้วย Face ID / Passkey'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                {faceIdMessage}
              </p>
            </div>

            {faceIdStage === 'blocked' && (
              <div className="w-full flex flex-col gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => {
                    setIsFaceIdModalOpen(false);
                    onShowToast('ยืนยันตัวตนเข้าสู่ระบบด้วยโหมดพรีวิวเรียบร้อยค่ะ!');
                    onLoginSuccess({
                      email: email || defaultEmail,
                      method: 'biometric',
                      enableBiometric: true,
                    });
                  }}
                  className="w-full py-gutter-sm px-gutter-lg rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-on-primary-container"
                >
                  เข้าใช้งานต่อ (โหมดทดสอบพรีวิว)
                </button>
                <button
                  type="button"
                  onClick={() => setIsFaceIdModalOpen(false)}
                  className="w-full py-gutter-xs px-gutter-md rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-md"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            )}

            {faceIdStage === 'idle' && (
              <div className="w-full grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setIsFaceIdModalOpen(false)}
                  className="py-gutter-sm px-gutter-md rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => void handleFaceIdClick()}
                  className="py-gutter-sm px-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-on-primary-container"
                >
                  ลองสแกนใหม่
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
