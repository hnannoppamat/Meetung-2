/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { PinLockModal } from './components/PinLockModal';
import { Toast } from './components/Toast';
import { BASELINE_MONTHLY_SUMMARY, INITIAL_STATE } from './data/initialData';
import { BankAccountsScreen } from './screens/BankAccountsScreen';
import { CurrencySettingsScreen } from './screens/CurrencySettingsScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { ExportReportScreen } from './screens/ExportReportScreen';
import { FinancialPlannerScreen } from './screens/FinancialPlannerScreen';
import { LedgerAndTaxScreen } from './screens/LedgerAndTaxScreen';
import { LoginScreen } from './screens/LoginScreen';
import { ProfileSettingsScreen } from './screens/ProfileSettingsScreen';
import { SecurityCenterScreen } from './screens/SecurityCenterScreen';
import { TransactionDetailScreen } from './screens/TransactionDetailScreen';
import { VoiceAndBillScanScreen } from './screens/VoiceAndBillScanScreen';
import {
  AppState,
  BankAccount,
  CurrencyRate,
  FinancialGoal,
  ScreenId,
  SecurityConfig,
  SecurityEvent,
  ShopProfile,
  Transaction,
} from './types';
import {
  authenticateWithBiometricPasskey,
  clearStoredPasskeyId,
  getStoredPasskeyId,
  registerBiometricPasskey,
} from './utils/biometric';
import {
  formatThaiTimestamp,
  hashSecretPBKDF2,
  verifySecretPBKDF2,
} from './utils/security';

const STORAGE_KEY = 'meetung_app_state_v1';
const BASELINE_TX_IDS = new Set(['tx-1', 'tx-2', 'tx-3', 'tx-4', 'tx-5']);
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;

type PinModalState =
  | null
  | 'setup'
  | 'disable'
  | { type: 'sensitive'; title: string; onConfirm: () => void };

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const mergedSecurity: SecurityConfig = {
      ...INITIAL_STATE.security,
      ...(parsed.security ?? {}),
      securityEvents: parsed.security?.securityEvents?.length
        ? parsed.security.securityEvents
        : INITIAL_STATE.security.securityEvents,
    };
    return {
      ...INITIAL_STATE,
      ...parsed,
      fxRates: parsed.fxRates?.length ? parsed.fxRates : INITIAL_STATE.fxRates,
      accounts: parsed.accounts?.length ? parsed.accounts : INITIAL_STATE.accounts,
      transactions: parsed.transactions?.length ? parsed.transactions : INITIAL_STATE.transactions,
      goals: parsed.goals?.length ? parsed.goals : INITIAL_STATE.goals,
      shopProfile: { ...INITIAL_STATE.shopProfile, ...(parsed.shopProfile ?? {}) },
      security: mergedSecurity,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function appendSecurityEvent(
  events: SecurityEvent[],
  action: string,
  detail: string,
  severity: 'info' | 'success' | 'warning' = 'info'
): SecurityEvent[] {
  const nextEvent: SecurityEvent = {
    id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    detail,
    timestamp: formatThaiTimestamp(),
    severity,
  };
  return [nextEvent, ...events].slice(0, 30);
}

export default function App() {
  const [state, setState] = useState<AppState>(loadState);
  const [screen, setScreen] = useState<ScreenId>(() =>
    loadState().isAuthenticated ? 'dashboard' : 'login'
  );
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => {
    const initial = loadState();
    return initial.isAuthenticated && initial.security.pinEnabled;
  });
  const [pinModal, setPinModal] = useState<PinModalState>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  };

  // Auto-lock after configured period of inactivity when PIN is enabled
  useEffect(() => {
    const minutes = state.security.autoLockMinutes;
    if (!state.isAuthenticated || !state.security.pinEnabled || isAppLocked || minutes <= 0) {
      return;
    }

    let timeoutId: number;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setIsAppLocked(true);
        setState((prev) => ({
          ...prev,
          security: {
            ...prev.security,
            securityEvents: appendSecurityEvent(
              prev.security.securityEvents,
              'ล็อคหน้าจออัตโนมัติ',
              `ไม่มีการใช้งานครบ ${minutes} นาที ระบบล็อคสมุดบัญชีเพื่อความปลอดภัย`,
              'info'
            ),
          },
        }));
      }, minutes * 60 * 1000);
    };

    resetTimer();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [state.isAuthenticated, state.security.pinEnabled, state.security.autoLockMinutes, isAppLocked]);

  // Compute dynamic monthly summary preserving exact Stitch initial figures plus user edits/additions
  const monthlySummary = useMemo(() => {
    let shopInc = BASELINE_MONTHLY_SUMMARY.shop.income;
    let shopExp = BASELINE_MONTHLY_SUMMARY.shop.expense;
    let personalInc = BASELINE_MONTHLY_SUMMARY.personal.income;
    let personalExp = BASELINE_MONTHLY_SUMMARY.personal.expense;

    let cogs = BASELINE_MONTHLY_SUMMARY.categories.cogs;
    let adsAndUtil = BASELINE_MONTHLY_SUMMARY.categories.adsAndUtil;
    let personalFood = BASELINE_MONTHLY_SUMMARY.categories.personalFood;

    const presentIds = new Set(state.transactions.map((t) => t.id));
    INITIAL_STATE.transactions.forEach((baseTx) => {
      if (!presentIds.has(baseTx.id)) {
        if (baseTx.type === 'income') {
          if (baseTx.scope === 'shop') shopInc -= baseTx.amountTHB;
          else personalInc -= baseTx.amountTHB;
        } else {
          if (baseTx.scope === 'shop') shopExp -= baseTx.amountTHB;
          else personalExp -= baseTx.amountTHB;
          if (baseTx.category.includes('ต้นทุน')) cogs -= baseTx.amountTHB;
          else if (baseTx.category.includes('โฆษณา')) adsAndUtil -= baseTx.amountTHB;
          else personalFood -= baseTx.amountTHB;
        }
      }
    });

    state.transactions.forEach((tx) => {
      if (!BASELINE_TX_IDS.has(tx.id)) {
        if (tx.type === 'income') {
          if (tx.scope === 'shop') shopInc += tx.amountTHB;
          else personalInc += tx.amountTHB;
        } else {
          if (tx.scope === 'shop') shopExp += tx.amountTHB;
          else personalExp += tx.amountTHB;

          if (tx.category.includes('ต้นทุน')) cogs += tx.amountTHB;
          else if (tx.category.includes('โฆษณา')) adsAndUtil += tx.amountTHB;
          else personalFood += tx.amountTHB;
        }
      }
    });

    return {
      summary: {
        shop: { income: shopInc, expense: shopExp, net: shopInc - shopExp },
        personal: { income: personalInc, expense: personalExp, net: personalInc - personalExp },
        all: {
          income: shopInc + personalInc,
          expense: shopExp + personalExp,
          net: shopInc + personalInc - (shopExp + personalExp),
        },
      },
      categoryTotals: {
        cogs: Math.max(0, cogs),
        adsAndUtil: Math.max(0, adsAndUtil),
        personalFood: Math.max(0, personalFood),
      },
    };
  }, [state.transactions]);

  const usdRate = state.fxRates.find((r) => r.code === 'USD')?.rateToTHB ?? 34.5;

  const handleNavigate = (target: ScreenId) => {
    setScreen(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateSecurity = (
    updates: Partial<SecurityConfig>,
    logAction?: { action: string; detail: string; severity?: 'info' | 'success' | 'warning' }
  ) => {
    setState((prev) => ({
      ...prev,
      security: {
        ...prev.security,
        ...updates,
        securityEvents: logAction
          ? appendSecurityEvent(
              prev.security.securityEvents,
              logAction.action,
              logAction.detail,
              logAction.severity ?? 'info'
            )
          : prev.security.securityEvents,
      },
    }));
  };

  const handleTogglePrivacy = () => {
    const next = !state.security.privacyMode;
    handleUpdateSecurity(
      { privacyMode: next },
      {
        action: next ? 'เปิดโหมดซ่อนยอดเงิน' : 'ปิดโหมดซ่อนยอดเงิน',
        detail: 'สลับการแสดงผลตัวเลขทางการเงินจากแถบด้านบน',
        severity: 'info',
      }
    );
    showToast(next ? 'ซ่อนยอดเงินบนหน้าจอแล้วค่ะ' : 'แสดงยอดเงินตามปกติแล้วค่ะ');
  };

  const handleLockNow = () => {
    if (!state.security.pinEnabled) {
      setPinModal('setup');
      return;
    }
    setIsAppLocked(true);
    handleUpdateSecurity(
      {},
      {
        action: 'ล็อคหน้าจอด้วยตนเอง',
        detail: 'ผู้ใช้กดล็อคสมุดบัญชีทันที',
        severity: 'info',
      }
    );
  };

  const runProtectedAction = (reason: string, action: () => void) => {
    if (state.security.pinEnabled && state.security.requirePinForSensitiveActions) {
      setPinModal({ type: 'sensitive', title: reason, onConfirm: action });
    } else {
      action();
    }
  };

  const verifyPinWithLockout = async (pin: string): Promise<boolean> => {
    const now = Date.now();
    if (state.security.lockoutUntil && state.security.lockoutUntil > now) {
      return false;
    }

    const ok = await verifySecretPBKDF2(
      pin,
      state.security.pinSalt ?? '',
      state.security.pinHash ?? ''
    );

    if (ok) {
      handleUpdateSecurity({ failedPinAttempts: 0, lockoutUntil: null });
      return true;
    }

    const nextAttempts = state.security.failedPinAttempts + 1;
    if (nextAttempts >= MAX_PIN_ATTEMPTS) {
      handleUpdateSecurity(
        {
          failedPinAttempts: MAX_PIN_ATTEMPTS,
          lockoutUntil: Date.now() + LOCKOUT_DURATION_MS,
        },
        {
          action: 'ล็อคชั่วคราว 30 วินาที',
          detail: 'กรอกรหัส PIN ผิดครบ 5 ครั้ง ระบบป้องกันการเดารหัสทำงานอัตโนมัติ',
          severity: 'warning',
        }
      );
    } else {
      handleUpdateSecurity({ failedPinAttempts: nextAttempts });
    }
    return false;
  };

  const handleCompletePinSetup = async (pin: string) => {
    const { saltHex, hashHex } = await hashSecretPBKDF2(pin);
    handleUpdateSecurity(
      {
        pinEnabled: true,
        pinHash: hashHex,
        pinSalt: saltHex,
        failedPinAttempts: 0,
        lockoutUntil: null,
      },
      {
        action: state.security.pinEnabled ? 'เปลี่ยนรหัส PIN 6 หลัก' : 'เปิดใช้งานรหัส PIN 6 หลัก',
        detail: 'เข้ารหัสรหัส PIN ด้วย PBKDF2-SHA256 แบบสุ่ม Salt เรียบร้อย',
        severity: 'success',
      }
    );
    setPinModal(null);
    setIsAppLocked(false);
    showToast('ตั้งรหัส PIN 6 หลักเรียบร้อยค่ะ!');
  };

  const handleBiometricUnlock = async () => {
    const hasPasskey = Boolean(getStoredPasskeyId());
    const result = hasPasskey
      ? await authenticateWithBiometricPasskey()
      : await registerBiometricPasskey(state.shopProfile.email, state.shopProfile.ownerName);

    if (!result.ok) {
      showToast(result.message);
      return;
    }

    handleUpdateSecurity(
      { failedPinAttempts: 0, lockoutUntil: null, biometricEnabled: true },
      {
        action: 'ปลดล็อคด้วย Face ID / Passkey',
        detail: 'ยืนยันตัวตนด้วยไบโอเมตริกซ์บนอุปกรณ์สำเร็จ',
        severity: 'success',
      }
    );

    if (isAppLocked) {
      setIsAppLocked(false);
      showToast('ปลดล็อคสมุดบัญชีด้วย Face ID สำเร็จค่ะ!');
      return;
    }

    if (pinModal === 'disable') {
      handleUpdateSecurity(
        { pinEnabled: false, pinHash: null, pinSalt: null },
        {
          action: 'ปิดการใช้งานรหัส PIN 6 หลัก',
          detail: 'ยืนยันตัวตนและปิดระบบล็อครหัส PIN แล้ว',
          severity: 'warning',
        }
      );
      setPinModal(null);
      showToast('ปิดการใช้งานรหัส PIN เรียบร้อยค่ะ');
      return;
    }

    if (pinModal && typeof pinModal === 'object') {
      const cb = pinModal.onConfirm;
      setPinModal(null);
      cb();
    }
  };

  const handleAddAccount = (newAcc: Omit<BankAccount, 'id'>) => {
    setState((prev) => ({
      ...prev,
      accounts: [{ ...newAcc, id: `acc-${Date.now()}` }, ...prev.accounts],
    }));
  };

  const handleSaveTransaction = (newTx: Omit<Transaction, 'id'>) => {
    const created: Transaction = { ...newTx, id: `tx-${Date.now()}` };
    setState((prev) => {
      const updatedAccounts = prev.accounts.map((acc) => {
        if (acc.id !== newTx.accountId) return acc;
        const deltaInAccCurrency =
          acc.currency === 'THB' ? newTx.amountTHB : newTx.amountTHB / usdRate;
        return {
          ...acc,
          balance:
            newTx.type === 'income'
              ? acc.balance + deltaInAccCurrency
              : Math.max(0, acc.balance - deltaInAccCurrency),
        };
      });
      return {
        ...prev,
        accounts: updatedAccounts,
        transactions: [created, ...prev.transactions],
      };
    });
  };

  const handleSelectTransaction = (txId: string) => {
    setState((prev) => ({ ...prev, selectedTransactionId: txId }));
    handleNavigate('detail');
  };

  const handleUpdateTransaction = (txId: string, updates: Partial<Transaction>) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === txId ? { ...t, ...updates } : t)),
    }));
  };

  const handleDeleteTransaction = (txId: string) => {
    runProtectedAction('ยืนยันรหัส PIN เพื่อลบรายการออกจากสมุดบัญชี', () => {
      setState((prev) => {
        const remaining = prev.transactions.filter((t) => t.id !== txId);
        return {
          ...prev,
          transactions: remaining,
          selectedTransactionId: remaining[0]?.id ?? '',
          security: {
            ...prev.security,
            securityEvents: appendSecurityEvent(
              prev.security.securityEvents,
              'ลบรายการบัญชี',
              'ลบรายการออกจากสมุดบัญชีหลังตรวจสอบสิทธิ์เรียบร้อย',
              'info'
            ),
          },
        };
      });
      showToast('ลบรายการออกจากสมุดบัญชีแล้วค่ะ');
      handleNavigate('ledger');
    });
  };

  const handleAddGoal = (goal: Omit<FinancialGoal, 'id'>) => {
    setState((prev) => ({
      ...prev,
      goals: [...prev.goals, { ...goal, id: `goal-${Date.now()}` }],
    }));
  };

  const handleSaveCurrencySettings = (
    baseCurrency: 'THB' | 'USD' | 'SGD',
    fxMode: 'auto' | 'custom',
    fxRates: CurrencyRate[]
  ) => {
    setState((prev) => ({
      ...prev,
      baseCurrency,
      fxMode,
      fxRates,
    }));
  };

  const handleUpdateProfile = (updates: Partial<ShopProfile>) => {
    setState((prev) => ({
      ...prev,
      shopProfile: { ...prev.shopProfile, ...updates },
    }));
  };

  const handleLoginSuccess = (info?: {
    email?: string;
    ownerName?: string;
    method: 'password' | 'register' | 'google' | 'biometric';
    newPasswordHash?: { saltHex: string; hashHex: string };
    enableBiometric?: boolean;
  }) => {
    const methodMeta: Record<
      'password' | 'register' | 'google' | 'biometric',
      { action: string; detail: string }
    > = {
      password: {
        action: 'เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน',
        detail: `เข้าสู่ระบบบัญชี ${info?.email || state.shopProfile.email}`,
      },
      register: {
        action: 'สมัครสมาชิกใหม่สำเร็จ',
        detail: `สร้างบัญชี ${info?.email || state.shopProfile.email} และเข้ารหัสรหัสผ่าน`,
      },
      google: {
        action: 'เข้าสู่ระบบด้วย Google',
        detail: `เชื่อมต่อบัญชี Google (${info?.email || state.shopProfile.email}) สำเร็จ`,
      },
      biometric: {
        action: 'เข้าสู่ระบบด้วย Face ID / Passkey',
        detail: 'ยืนยันตัวตนด้วยไบโอเมตริกซ์สำเร็จ',
      },
    };
    const meta = methodMeta[info?.method ?? 'password'];

    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      shopProfile: {
        ...prev.shopProfile,
        email: info?.email ? info.email : prev.shopProfile.email,
        ownerName: info?.ownerName ? info.ownerName : prev.shopProfile.ownerName,
      },
      security: {
        ...prev.security,
        passwordHash: info?.newPasswordHash ? info.newPasswordHash.hashHex : prev.security.passwordHash,
        passwordSalt: info?.newPasswordHash ? info.newPasswordHash.saltHex : prev.security.passwordSalt,
        biometricEnabled: info?.enableBiometric ? true : prev.security.biometricEnabled,
        failedPinAttempts: 0,
        lockoutUntil: null,
        securityEvents: appendSecurityEvent(
          prev.security.securityEvents,
          meta.action,
          meta.detail,
          'success'
        ),
      },
    }));
    setIsAppLocked(false);
    handleNavigate('dashboard');
  };

  const handleSignOut = () => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      security: {
        ...prev.security,
        securityEvents: appendSecurityEvent(
          prev.security.securityEvents,
          'ออกจากระบบ',
          'สิ้นสุดเซสชันการใช้งานบนอุปกรณ์นี้',
          'info'
        ),
      },
    }));
    setIsAppLocked(false);
    setPinModal(null);
    showToast('ออกจากระบบเรียบร้อยค่ะ');
    handleNavigate('login');
  };

  const handleResetLocalData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    clearStoredPasskeyId();
    setState({ ...INITIAL_STATE, isAuthenticated: false });
    setIsAppLocked(false);
    setPinModal(null);
    showToast('ล้างข้อมูลสมุดบัญชีในเครื่องนี้เรียบร้อยค่ะ');
    handleNavigate('login');
  };

  if (screen === 'login') {
    return (
      <>
        <LoginScreen
          defaultEmail={state.shopProfile.email}
          ownerName={state.shopProfile.ownerName}
          security={state.security}
          onLoginSuccess={handleLoginSuccess}
          onShowToast={showToast}
        />
        <Toast message={toastMsg} />
      </>
    );
  }

  const activeTab: 'dashboard' | 'accounts' | 'record' | 'ledger' | 'profile' =
    screen === 'planner'
      ? 'dashboard'
      : screen === 'export' || screen === 'detail'
      ? 'ledger'
      : screen === 'currency' || screen === 'security'
      ? 'profile'
      : screen;

  const contextualHeader =
    screen === 'planner'
      ? {
          title: 'วางแผนและงบประมาณ',
          subtitle: 'ผู้ช่วยจัดงบประมาณและเป้าหมายออม',
          backTarget: 'dashboard' as ScreenId,
          backLabel: 'กลับไปหน้าภาพรวม',
          rightSlot: (
            <span className="inline-flex items-center gap-gutter-xs bg-accent/20 text-light-on-surface px-gutter-sm py-gutter-xs rounded-full border border-accent/40 shrink-0">
              <span
                className="material-symbols-outlined text-body-md text-light-tertiary"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <span className="font-label text-label-md whitespace-nowrap">AI แนะนำ</span>
            </span>
          ),
        }
      : screen === 'export'
      ? {
          title: 'ส่งออกรายงานบัญชี',
          subtitle: 'สรุปงบและเอกสารยื่นภาษี',
          backTarget: 'ledger' as ScreenId,
          backLabel: 'กลับไปหน้าสมุดบัญชี',
          rightSlot: (
            <span className="inline-flex items-center gap-gutter-xs bg-accent/20 text-light-tertiary px-gutter-sm py-gutter-xs rounded-full shrink-0">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                task_alt
              </span>
              <span className="font-label text-label-sm whitespace-nowrap">บิลครบ 94%</span>
            </span>
          ),
        }
      : screen === 'detail'
      ? {
          title: 'รายละเอียดรายการ',
          subtitle: 'ตรวจสอบและแก้ไขใบเสร็จ',
          backTarget: 'ledger' as ScreenId,
          backLabel: 'กลับไปหน้าสมุดบัญชี',
          rightSlot: (
            <span className="inline-flex items-center gap-gutter-xs bg-light-primary-container/25 text-light-on-primary-container px-gutter-sm py-gutter-xs rounded-full shrink-0">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                verified
              </span>
              <span className="font-label text-label-sm whitespace-nowrap">ลดหย่อนภาษีได้</span>
            </span>
          ),
        }
      : screen === 'currency'
      ? {
          title: 'ตั้งค่าสกุลเงินและเรทเงิน',
          subtitle: 'อัปเดตล่าสุด 14 ธ.ค. 69 • 10:30 น.',
          backTarget: 'accounts' as ScreenId,
          backLabel: 'ย้อนกลับไปหน้าบัญชีธนาคาร',
          rightSlot: (
            <button
              type="button"
              onClick={() => showToast('อัปเดตเรทเงินล่าสุดจากธนาคารกลางแล้วค่ะ')}
              aria-label="รีเฟรชอัตราแลกเปลี่ยน"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-accent/20 text-light-on-surface border border-accent/40 hover:bg-accent/30 transition-colors duration-150 active:scale-95 shrink-0"
            >
              <span
                className="material-symbols-outlined text-title-lg text-light-on-surface"
                aria-hidden="true"
              >
                sync
              </span>
            </button>
          ),
        }
      : screen === 'security'
      ? {
          title: 'ศูนย์ความปลอดภัย',
          subtitle: 'รหัส PIN, Face ID และการปกป้องข้อมูล',
          backTarget: 'profile' as ScreenId,
          backLabel: 'กลับไปหน้าโปรไฟล์',
          rightSlot: (
            <span className="inline-flex items-center gap-gutter-xs bg-light-primary-container/25 text-light-primary px-gutter-sm py-gutter-xs rounded-full shrink-0">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                verified_user
              </span>
              <span className="font-label text-label-sm whitespace-nowrap">
                {state.security.pinEnabled ? 'ล็อค PIN เปิดอยู่' : 'ตั้งค่าได้ทันที'}
              </span>
            </span>
          ),
        }
      : undefined;

  const selectedTx =
    state.transactions.find((t) => t.id === state.selectedTransactionId) ?? state.transactions[0];

  return (
    <>
      <AppShell
        activeScreen={screen}
        activeTab={activeTab}
        usdRate={usdRate}
        privacyMode={state.security.privacyMode}
        pinEnabled={state.security.pinEnabled}
        onTogglePrivacy={handleTogglePrivacy}
        onLockNow={handleLockNow}
        onNavigate={handleNavigate}
        contextualHeader={contextualHeader}
      >
        {screen === 'dashboard' && (
          <DashboardScreen
            summary={monthlySummary.summary}
            categoryTotals={monthlySummary.categoryTotals}
            transactions={state.transactions}
            privacyMode={state.security.privacyMode}
            onNavigate={handleNavigate}
            onSelectTransaction={handleSelectTransaction}
          />
        )}

        {screen === 'accounts' && (
          <BankAccountsScreen
            accounts={state.accounts}
            fxRates={state.fxRates}
            privacyMode={state.security.privacyMode}
            onAddAccount={handleAddAccount}
            onShowToast={showToast}
          />
        )}

        {screen === 'record' && (
          <VoiceAndBillScanScreen
            accounts={state.accounts}
            fxRates={state.fxRates}
            onSaveTransaction={handleSaveTransaction}
            onShowToast={showToast}
          />
        )}

        {screen === 'ledger' && (
          <LedgerAndTaxScreen
            transactions={state.transactions}
            privacyMode={state.security.privacyMode}
            onSelectTransaction={handleSelectTransaction}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'detail' && selectedTx && (
          <TransactionDetailScreen
            transaction={selectedTx}
            accounts={state.accounts}
            onSaveChanges={handleUpdateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {screen === 'export' && (
          <ExportReportScreen
            monthlySummary={monthlySummary.summary.all}
            transactions={state.transactions}
            privacyMode={state.security.privacyMode}
            onProtectedAction={runProtectedAction}
            onShowToast={showToast}
          />
        )}

        {screen === 'planner' && (
          <FinancialPlannerScreen
            goals={state.goals}
            categoryTotals={monthlySummary.categoryTotals}
            privacyMode={state.security.privacyMode}
            onAddGoal={handleAddGoal}
            onShowToast={showToast}
          />
        )}

        {screen === 'currency' && (
          <CurrencySettingsScreen
            baseCurrency={state.baseCurrency}
            fxMode={state.fxMode}
            fxRates={state.fxRates}
            onSaveSettings={handleSaveCurrencySettings}
            onShowToast={showToast}
          />
        )}

        {screen === 'profile' && (
          <ProfileSettingsScreen
            profile={state.shopProfile}
            accounts={state.accounts}
            baseCurrency={state.baseCurrency}
            pinEnabled={state.security.pinEnabled}
            privacyMode={state.security.privacyMode}
            onUpdateProfile={handleUpdateProfile}
            onNavigate={handleNavigate}
            onSignOut={handleSignOut}
            onShowToast={showToast}
          />
        )}

        {screen === 'security' && (
          <SecurityCenterScreen
            security={state.security}
            onOpenPinSetup={() => setPinModal('setup')}
            onDisablePin={() => setPinModal('disable')}
            onLockNow={handleLockNow}
            onUpdateSecurity={handleUpdateSecurity}
            onResetLocalData={handleResetLocalData}
            onShowToast={showToast}
          />
        )}
      </AppShell>

      {/* Fullscreen App Lock Overlay */}
      {state.isAuthenticated && isAppLocked && (
        <PinLockModal
          mode="unlock"
          title="ปลดล็อคสมุดบัญชีมีตังค์"
          subtitle="กรอกรหัส PIN 6 หลักเพื่อเข้าใช้งานต่อค่ะ"
          lockoutUntil={state.security.lockoutUntil}
          failedAttempts={state.security.failedPinAttempts}
          biometricEnabled={state.security.biometricEnabled}
          onVerifyPin={async (pin) => {
            const ok = await verifyPinWithLockout(pin);
            if (ok) {
              setIsAppLocked(false);
              handleUpdateSecurity(
                {},
                {
                  action: 'ปลดล็อคหน้าจอด้วย PIN',
                  detail: 'ยืนยันรหัส PIN 6 หลักสำเร็จ',
                  severity: 'success',
                }
              );
              showToast('ปลดล็อคสมุดบัญชีเรียบร้อยค่ะ');
            }
            return ok;
          }}
          onBiometricUnlock={() => void handleBiometricUnlock()}
        />
      )}

      {/* Setup / Disable / Sensitive Action PIN Modal */}
      {!isAppLocked && pinModal === 'setup' && (
        <PinLockModal
          mode="setup"
          title={state.security.pinEnabled ? 'ตั้งรหัส PIN 6 หลักใหม่' : 'สร้างรหัส PIN 6 หลัก'}
          subtitle="ใช้สำหรับล็อคสมุดบัญชีและยืนยันรายการสำคัญ"
          lockoutUntil={null}
          failedAttempts={0}
          onCompleteSetup={handleCompletePinSetup}
          onCancel={() => setPinModal(null)}
        />
      )}

      {!isAppLocked && pinModal === 'disable' && (
        <PinLockModal
          mode="verify"
          title="ยืนยันรหัส PIN เพื่อปิดการล็อค"
          subtitle="กรอกรหัส PIN ปัจจุบันเพื่อยืนยันการปิดระบบล็อค"
          lockoutUntil={state.security.lockoutUntil}
          failedAttempts={state.security.failedPinAttempts}
          biometricEnabled={state.security.biometricEnabled}
          onVerifyPin={async (pin) => {
            const ok = await verifyPinWithLockout(pin);
            if (ok) {
              handleUpdateSecurity(
                { pinEnabled: false, pinHash: null, pinSalt: null },
                {
                  action: 'ปิดการใช้งานรหัส PIN 6 หลัก',
                  detail: 'ยืนยันตัวตนและปิดระบบล็อครหัส PIN แล้ว',
                  severity: 'warning',
                }
              );
              setPinModal(null);
              showToast('ปิดการใช้งานรหัส PIN เรียบร้อยค่ะ');
            }
            return ok;
          }}
          onBiometricUnlock={() => void handleBiometricUnlock()}
          onCancel={() => setPinModal(null)}
        />
      )}

      {!isAppLocked && pinModal && typeof pinModal === 'object' && (
        <PinLockModal
          mode="verify"
          title="ยืนยันรหัส PIN 6 หลัก"
          subtitle={pinModal.title}
          lockoutUntil={state.security.lockoutUntil}
          failedAttempts={state.security.failedPinAttempts}
          biometricEnabled={state.security.biometricEnabled}
          onVerifyPin={async (pin) => {
            const ok = await verifyPinWithLockout(pin);
            if (ok) {
              const callback = pinModal.onConfirm;
              setPinModal(null);
              callback();
            }
            return ok;
          }}
          onBiometricUnlock={() => void handleBiometricUnlock()}
          onCancel={() => setPinModal(null)}
        />
      )}

      <Toast message={toastMsg} />
    </>
  );
}
