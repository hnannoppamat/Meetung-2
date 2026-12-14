import React, { useEffect, useState } from 'react';
import { MASCOT_FALLBACK_URL, MASCOT_HOTLINK_URL } from '../data/initialData';
import { ResilientImage } from './ResilientImage';

interface PinLockModalProps {
  mode: 'unlock' | 'setup' | 'verify';
  title: string;
  subtitle: string;
  lockoutUntil: number | null;
  failedAttempts: number;
  biometricEnabled?: boolean;
  onVerifyPin?: (pin: string) => Promise<boolean>;
  onCompleteSetup?: (pin: string) => Promise<void>;
  onBiometricUnlock?: () => void;
  onCancel?: () => void;
}

export const PinLockModal: React.FC<PinLockModalProps> = ({
  mode,
  title,
  subtitle,
  lockoutUntil,
  failedAttempts,
  biometricEnabled = false,
  onVerifyPin,
  onCompleteSetup,
  onBiometricUnlock,
  onCancel,
}) => {
  const [digits, setDigits] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    const updateCountdown = () => {
      if (!lockoutUntil) {
        setSecondsLeft(0);
        return;
      }
      const diff = Math.ceil((lockoutUntil - Date.now()) / 1000);
      setSecondsLeft(diff > 0 ? diff : 0);
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 500);
    return () => window.clearInterval(timer);
  }, [lockoutUntil]);

  const isLockedOut = secondsLeft > 0 && mode !== 'setup';

  const handleDigit = async (num: string) => {
    if (isBusy || isLockedOut || digits.length >= 6) return;
    setErrorMsg(null);
    const next = digits + num;
    setDigits(next);

    if (next.length === 6) {
      if (mode === 'setup') {
        if (!firstPin) {
          setFirstPin(next);
          setDigits('');
          return;
        }
        if (next !== firstPin) {
          setErrorMsg('รหัส PIN ทั้งสองครั้งไม่ตรงกัน กรุณาลองใหม่ค่ะ');
          setFirstPin(null);
          setDigits('');
          return;
        }
        setIsBusy(true);
        try {
          if (onCompleteSetup) {
            await onCompleteSetup(next);
          }
        } finally {
          setIsBusy(false);
          setDigits('');
          setFirstPin(null);
        }
      } else if (onVerifyPin) {
        setIsBusy(true);
        try {
          const ok = await onVerifyPin(next);
          if (!ok) {
            setErrorMsg('รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้งค่ะ');
          }
        } finally {
          setIsBusy(false);
          setDigits('');
        }
      }
    }
  };

  const handleBackspace = () => {
    if (isBusy || isLockedOut) return;
    setDigits((prev) => prev.slice(0, -1));
  };

  // Allow keyboard numeric input on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        void handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape' && onCancel && mode !== 'unlock') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const displayTitle =
    mode === 'setup' && firstPin ? 'ยืนยันรหัส PIN 6 หลักอีกครั้ง' : title;
  const displaySubtitle =
    mode === 'setup' && firstPin
      ? 'กรอกรหัส PIN เดิมซ้ำเพื่อบันทึกการตั้งค่าความปลอดภัย'
      : subtitle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-lock-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-page-margin ${
        mode === 'unlock' ? 'bg-light-surface' : 'bg-light-scrim/50 backdrop-blur-xs'
      }`}
    >
      <div className="w-full max-w-sm bg-light-surface-container-lowest rounded-xl p-gutter-lg shadow-lg border border-light-outline-variant/50 flex flex-col items-center gap-gutter-md">
        {/* Top Row */}
        <div className="w-full flex items-center justify-between">
          <div className="inline-flex items-center gap-gutter-xs text-light-primary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              verified_user
            </span>
            <span className="font-label text-label-md">ระบบล็อค PIN 6 หลัก</span>
          </div>
          {onCancel && mode !== 'unlock' && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="ปิดหน้าต่างรหัส PIN"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>

        {/* Mascot & Heading */}
        <div className="flex flex-col items-center text-center gap-gutter-xs">
          <ResilientImage
            primarySrc={MASCOT_HOTLINK_URL}
            fallbackSrc={MASCOT_FALLBACK_URL}
            alt="น้องมีตังค์ ความปลอดภัย"
            className="w-16 h-16 rounded-full object-cover border-2 border-light-primary-container shadow-sm"
          />
          <h2 id="pin-lock-title" className="font-headline text-headline-sm text-light-on-surface">
            {displayTitle}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            {displaySubtitle}
          </p>
        </div>

        {/* 6-Dot PIN Indicator */}
        <div
          aria-label={`กรอกแล้ว ${digits.length} จาก 6 หลัก`}
          className="flex items-center justify-center gap-gutter-sm py-gutter-xs"
        >
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const filled = idx < digits.length;
            return (
              <span
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                  filled
                    ? 'bg-light-primary border-light-primary scale-110'
                    : 'bg-light-surface-container-low border-light-outline-variant'
                }`}
              />
            );
          })}
        </div>

        {/* Lockout / Error Feedback */}
        {isLockedOut ? (
          <div className="w-full bg-light-error-container text-light-on-error-container rounded-lg p-gutter-sm text-center font-label text-label-md tabular-nums">
            กรอกรหัสผิดเกินกำหนด กรุณารออีก {secondsLeft} วินาทีค่ะ
          </div>
        ) : errorMsg ? (
          <div className="w-full bg-light-error-container text-light-on-error-container rounded-lg p-gutter-sm text-center font-label text-label-md">
            {errorMsg}
            {mode !== 'setup' && failedAttempts > 0 && (
              <span className="block font-body text-body-sm mt-0.5 tabular-nums">
                เหลือโอกาสอีก {Math.max(0, 5 - failedAttempts)} ครั้งก่อนล็อคชั่วคราว
              </span>
            )}
          </div>
        ) : null}

        {/* Numeric Keypad */}
        <div className="w-full grid grid-cols-3 gap-gutter-sm pt-gutter-xs">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              disabled={isBusy || isLockedOut}
              onClick={() => void handleDigit(num)}
              className="h-14 rounded-xl bg-light-surface-container-low hover:bg-light-surface-container active:scale-95 text-light-on-surface font-mono text-headline-sm tabular-nums transition-all duration-150 disabled:opacity-40"
            >
              {num}
            </button>
          ))}

          {/* Bottom-Left: Biometric or Blank */}
          {mode !== 'setup' && biometricEnabled && onBiometricUnlock ? (
            <button
              type="button"
              disabled={isBusy || isLockedOut}
              onClick={onBiometricUnlock}
              aria-label="ปลดล็อคด้วย Face ID หรือลายนิ้วมือ"
              className="h-14 rounded-xl bg-light-primary-container/25 hover:bg-light-primary-container/40 text-light-primary flex items-center justify-center active:scale-95 transition-all duration-150 disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                face
              </span>
            </button>
          ) : (
            <div />
          )}

          {/* Bottom-Center: 0 */}
          <button
            type="button"
            disabled={isBusy || isLockedOut}
            onClick={() => void handleDigit('0')}
            className="h-14 rounded-xl bg-light-surface-container-low hover:bg-light-surface-container active:scale-95 text-light-on-surface font-mono text-headline-sm tabular-nums transition-all duration-150 disabled:opacity-40"
          >
            0
          </button>

          {/* Bottom-Right: Backspace */}
          <button
            type="button"
            disabled={isBusy || isLockedOut || digits.length === 0}
            onClick={handleBackspace}
            aria-label="ลบตัวเลขล่าสุด"
            className="h-14 rounded-xl bg-light-surface-container-low hover:bg-light-surface-container active:scale-95 text-light-on-surface-variant flex items-center justify-center transition-all duration-150 disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              backspace
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
