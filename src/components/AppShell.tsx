import React from 'react';
import { ScreenId } from '../types';
import { MASCOT_FALLBACK_URL, MASCOT_HOTLINK_URL } from '../data/initialData';
import { ResilientImage } from './ResilientImage';

interface AppShellProps {
  activeScreen: ScreenId;
  activeTab: 'dashboard' | 'accounts' | 'record' | 'ledger' | 'profile';
  usdRate: number;
  privacyMode: boolean;
  pinEnabled: boolean;
  onTogglePrivacy: () => void;
  onLockNow: () => void;
  onNavigate: (screen: ScreenId) => void;
  contextualHeader?: {
    title: string;
    subtitle: string;
    backTarget: ScreenId;
    backLabel: string;
    rightSlot?: React.ReactNode;
  };
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: 'dashboard' | 'accounts' | 'record' | 'ledger' | 'profile';
  label: string;
  icon: string;
}> = [
  { id: 'dashboard', label: 'ภาพรวม', icon: 'pie_chart' },
  { id: 'accounts', label: 'บัญชี', icon: 'account_balance_wallet' },
  { id: 'record', label: 'บันทึก AI', icon: 'mic' },
  { id: 'ledger', label: 'รายการ', icon: 'receipt_long' },
  { id: 'profile', label: 'โปรไฟล์', icon: 'person' },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeScreen,
  activeTab,
  usdRate,
  privacyMode,
  pinEnabled,
  onTogglePrivacy,
  onLockNow,
  onNavigate,
  contextualHeader,
  children,
}) => {
  return (
    <div className="min-h-screen w-full bg-light-background text-light-on-background font-body lg:flex lg:justify-center">
      {/* Desktop Left Sidebar (visible on lg+ for full-viewport 1440px balance) */}
      <aside
        aria-label="แถบนำทางเดสก์ท็อป"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-light-surface-container-lowest border-r border-light-outline-variant/40 p-gutter-md justify-between"
      >
        <div className="flex flex-col gap-gutter-lg">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-gutter-sm text-left rounded-xl p-gutter-xs hover:bg-light-surface-container-low transition-colors duration-150"
          >
            <ResilientImage
              primarySrc={MASCOT_HOTLINK_URL}
              fallbackSrc={MASCOT_FALLBACK_URL}
              alt="น้องมีตังค์ ผู้ช่วยบัญชี"
              className="w-11 h-11 rounded-full object-cover border-2 border-light-primary-container shadow-sm shrink-0"
            />
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-light-on-surface leading-none">
                มีตังค์
              </span>
              <span className="font-label text-label-md text-light-on-surface-variant">
                ผู้ช่วยบัญชีมืออาชีพ
              </span>
            </div>
          </button>

          <nav aria-label="เมนูหลักเดสก์ท็อป" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full text-left transition-colors duration-150 ${
                    isActive
                      ? 'bg-light-primary-container/30 text-light-primary font-semibold'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-lg ${
                      isActive ? 'material-symbols-filled text-light-primary' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-label-lg whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-light-outline-variant/40 pt-gutter-md flex flex-col gap-gutter-xs">
            <span className="px-gutter-md font-label text-label-sm text-light-on-surface-variant">
              เครื่องมือเพิ่มเติม
            </span>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full text-left transition-colors duration-150 ${
                activeScreen === 'planner'
                  ? 'bg-accent/25 text-light-on-surface font-semibold'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-label text-label-md whitespace-nowrap">วางแผนและงบประมาณ</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('export')}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full text-left transition-colors duration-150 ${
                activeScreen === 'export'
                  ? 'bg-accent/25 text-light-on-surface font-semibold'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                summarize
              </span>
              <span className="font-label text-label-md whitespace-nowrap">ส่งออกรายงานบัญชี</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('currency')}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full text-left transition-colors duration-150 ${
                activeScreen === 'currency'
                  ? 'bg-accent/25 text-light-on-surface font-semibold'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                currency_exchange
              </span>
              <span className="font-label text-label-md whitespace-nowrap">ตั้งค่าสกุลเงิน</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('security')}
              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full text-left transition-colors duration-150 ${
                activeScreen === 'security'
                  ? 'bg-light-primary-container/30 text-light-primary font-semibold'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                verified_user
              </span>
              <span className="font-label text-label-md whitespace-nowrap">ความปลอดภัย</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <div className="grid grid-cols-2 gap-gutter-xs">
            <button
              type="button"
              onClick={onTogglePrivacy}
              aria-label="ซ่อนหรือแสดงยอดเงิน"
              aria-pressed={privacyMode}
              className={`flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-xl border transition-colors ${
                privacyMode
                  ? 'bg-light-primary-container/25 border-light-primary/40 text-light-primary'
                  : 'bg-light-surface-container-low border-light-outline-variant/50 text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                {privacyMode ? 'visibility_off' : 'visibility'}
              </span>
              <span className="font-label text-label-sm whitespace-nowrap">
                {privacyMode ? 'ซ่อนยอด' : 'แสดงยอด'}
              </span>
            </button>
            {pinEnabled ? (
              <button
                type="button"
                onClick={onLockNow}
                aria-label="ล็อคหน้าจอ"
                className="flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-xl bg-light-surface-container-low border border-light-outline-variant/50 text-light-on-surface hover:bg-light-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-body-lg text-light-primary" aria-hidden="true">
                  lock
                </span>
                <span className="font-label text-label-sm whitespace-nowrap">ล็อคจอ</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('security')}
                aria-label="ตั้งรหัส PIN"
                className="flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-xl bg-light-surface-container-low border border-light-outline-variant/50 text-light-on-surface-variant hover:bg-light-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  shield_lock
                </span>
                <span className="font-label text-label-sm whitespace-nowrap">ตั้ง PIN</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('currency')}
            className="flex items-center justify-between gap-gutter-xs bg-light-surface-container-low px-gutter-md py-gutter-sm rounded-xl border border-light-outline-variant/50 hover:bg-light-surface-container transition-colors"
          >
            <span className="flex items-center gap-gutter-xs text-light-primary">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                currency_exchange
              </span>
              <span className="font-label text-label-md">เรทวันนี้</span>
            </span>
            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
              1 USD = ฿{usdRate.toFixed(2)}
            </span>
          </button>
        </div>
      </aside>

      {/* Main App Container: Mobile exact 448px Stitch column, expanding cleanly on lg+ */}
      <div className="min-h-screen w-full max-w-md lg:max-w-4xl mx-auto lg:mx-0 bg-light-surface flex flex-col justify-between pb-gutter-xl lg:pb-gutter-lg">
        {/* Top Header */}
        {contextualHeader ? (
          <header className="sticky top-0 z-20 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant/40 px-page-margin lg:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onNavigate(contextualHeader.backTarget)}
                aria-label={contextualHeader.backLabel}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant/50 hover:bg-light-surface-container transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  arrow_back
                </span>
              </button>
              <div className="flex flex-col">
                <h1 className="font-headline text-headline-sm text-light-on-surface leading-none">
                  {contextualHeader.title}
                </h1>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  {contextualHeader.subtitle}
                </span>
              </div>
            </div>
            {contextualHeader.rightSlot}
          </header>
        ) : (
          <header className="sticky top-0 z-20 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant/40 px-page-margin lg:px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <ResilientImage
                primarySrc={MASCOT_HOTLINK_URL}
                fallbackSrc={MASCOT_FALLBACK_URL}
                alt="น้องมีตังค์ ผู้ช่วยบัญชี"
                className="w-10 h-10 rounded-full object-cover border-2 border-light-primary-container shadow-sm shrink-0"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-headline-sm text-light-on-surface leading-none truncate">
                  มีตังค์
                </span>
                <span className="font-label text-label-md text-light-on-surface-variant truncate">
                  ผู้ช่วยบัญชีมืออาชีพ
                </span>
              </div>
            </div>

            <div className="flex items-center gap-gutter-xs shrink-0">
              <button
                type="button"
                onClick={onTogglePrivacy}
                aria-label="ซ่อนหรือแสดงยอดเงิน"
                aria-pressed={privacyMode}
                title={privacyMode ? 'แสดงยอดเงิน' : 'ซ่อนยอดเงิน'}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors duration-150 ${
                  privacyMode
                    ? 'bg-light-primary-container/30 text-light-primary border-light-primary/40'
                    : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant/50 hover:bg-light-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {privacyMode ? 'visibility_off' : 'visibility'}
                </span>
              </button>

              {pinEnabled && (
                <button
                  type="button"
                  onClick={onLockNow}
                  aria-label="ล็อคหน้าจอ"
                  title="ล็อคหน้าจอทันที"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant/50 hover:bg-light-surface-container transition-colors duration-150"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    lock
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('currency')}
                className="flex items-center gap-gutter-xs bg-light-surface-container-low px-gutter-sm py-gutter-xs rounded-full border border-light-outline-variant/50 hover:bg-light-surface-container transition-colors duration-150"
              >
                <span
                  className="material-symbols-outlined text-body-md text-light-primary"
                  aria-hidden="true"
                >
                  currency_exchange
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
                  1 USD = ฿{usdRate.toFixed(2)}
                </span>
              </button>
            </div>
          </header>
        )}

        {/* Screen Main Content */}
        <main className="flex-1 px-page-margin lg:px-gutter-lg pt-gutter-md pb-gutter-xl flex flex-col gap-gutter-md">
          {children}
        </main>

        {/* Bottom App Navigation Shell (Mobile / Tablet, hidden on lg+ sidebar layout) */}
        <nav
          aria-label="เมนูหลัก"
          className="sticky bottom-0 z-20 lg:hidden bg-light-surface-container-lowest border-t border-light-outline-variant/40 px-gutter-sm py-gutter-xs grid grid-cols-5 items-center"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-gutter-xs py-gutter-xs transition-colors duration-150 ${
                  isActive
                    ? 'text-light-primary'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                {isActive ? (
                  <span className="w-12 h-8 rounded-full bg-light-primary-container/30 flex items-center justify-center">
                    <span
                      className="material-symbols-outlined material-symbols-filled text-title-lg text-light-primary"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                  </span>
                ) : (
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {item.icon}
                  </span>
                )}
                <span className="font-label text-label-md whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
