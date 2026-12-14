import React, { useState } from 'react';
import { ScopeFilter, ScreenId, Transaction } from '../types';
import { formatTHB } from '../utils/thaiParser';
import { maskMoneyDisplay } from '../utils/security';

interface DashboardScreenProps {
  summary: {
    all: { income: number; expense: number; net: number };
    shop: { income: number; expense: number; net: number };
    personal: { income: number; expense: number; net: number };
  };
  categoryTotals: {
    cogs: number;
    adsAndUtil: number;
    personalFood: number;
  };
  transactions: Transaction[];
  privacyMode: boolean;
  onNavigate: (screen: ScreenId) => void;
  onSelectTransaction: (txId: string) => void;
}

const SCOPE_TIPS: Record<ScopeFilter, string> = {
  all: 'น้องมีตังค์แนะนำ: เดือนนี้มีกำไรดีเลยค่ะ อย่าลืมแบ่งเงิน ฿4,210 เก็บไว้สำรองภาษีสิ้นปีนะคะ',
  shop: 'บัญชีร้านค้า: ต้นทุนสินค้าอยู่ที่ 48% ของรายรับ ถือว่าควบคุมต้นทุนได้ดีมากค่ะ!',
  personal: 'บัญชีส่วนตัว: เดือนนี้ใช้จ่ายไป 55% ของรายรับ เหลือเงินออมเพิ่มขึ้นจากเดือนก่อนค่ะ',
};

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  summary,
  categoryTotals,
  transactions,
  privacyMode,
  onNavigate,
  onSelectTransaction,
}) => {
  const [scope, setScope] = useState<ScopeFilter>('all');

  const activeSummary = summary[scope];
  const filteredRecent = transactions
    .filter((tx) => (scope === 'all' ? true : tx.scope === scope))
    .slice(0, 4);

  const totalExpenseForChart =
    categoryTotals.cogs + categoryTotals.adsAndUtil + categoryTotals.personalFood || 1;
  const pctCogs = Math.round((categoryTotals.cogs / totalExpenseForChart) * 100);
  const pctAds = Math.round((categoryTotals.adsAndUtil / totalExpenseForChart) * 100);
  const pctPersonal = Math.max(0, 100 - pctCogs - pctAds);

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Scope Switcher Tabs */}
      <div className="w-full lg:max-w-md">
        <div
          role="tablist"
          aria-label="เลือกดูภาพรวมบัญชี"
          className="grid grid-cols-3 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
        >
          {(
            [
              { key: 'all', label: 'ทั้งหมด' },
              { key: 'shop', label: 'ร้านค้า' },
              { key: 'personal', label: 'ส่วนตัว' },
            ] as const
          ).map((item) => {
            const active = scope === item.key;
            return (
              <button
                key={item.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setScope(item.key)}
                className={`py-gutter-xs px-gutter-sm rounded-full transition-colors duration-150 ${
                  active
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-label-md whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Desktop 2-Col / Mobile 1-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
        <div className="flex flex-col gap-gutter-md">
          {/* Monthly Profit / Cashflow Hero Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  กำไรสุทธิเดือน ธ.ค. 2569
                </span>
                <h1 className="font-display text-display-lg-mobile text-light-tertiary tabular-nums">
                  {maskMoneyDisplay(
                    `${activeSummary.net >= 0 ? '+' : '-'}${formatTHB(activeSummary.net)}`,
                    privacyMode
                  )}
                </h1>
              </div>
              <span className="inline-flex items-center gap-gutter-xs bg-light-tertiary-container/20 text-light-tertiary px-gutter-sm py-gutter-xs rounded-full">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  trending_up
                </span>
                <span className="font-label text-label-md">+12.4%</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-body-md text-light-tertiary"
                    aria-hidden="true"
                  >
                    arrow_downward
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    รายรับรวม
                  </span>
                </div>
                <span className="font-title text-title-md text-light-tertiary tabular-nums">
                  {maskMoneyDisplay(`+${formatTHB(activeSummary.income)}`, privacyMode)}
                </span>
              </div>

              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-body-md text-light-error"
                    aria-hidden="true"
                  >
                    arrow_upward
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    รายจ่ายรวม
                  </span>
                </div>
                <span className="font-title text-title-md text-light-error tabular-nums">
                  {maskMoneyDisplay(`-${formatTHB(activeSummary.expense)}`, privacyMode)}
                </span>
              </div>
            </div>

            {/* Beginner Accountant Tip */}
            <div className="bg-accent/15 border border-accent/40 rounded-lg p-gutter-sm flex items-start gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface shrink-0"
                aria-hidden="true"
              >
                lightbulb
              </span>
              <p className="font-body text-body-sm text-light-on-surface text-pretty">
                {SCOPE_TIPS[scope]}
              </p>
            </div>
          </section>

          {/* Quick Record Actions */}
          <section className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('record')}
              className="bg-light-primary text-light-on-primary rounded-xl p-gutter-md shadow-sm flex items-center gap-gutter-sm text-left hover:bg-light-on-primary-container transition-colors duration-150 active:scale-[0.98]"
            >
              <span className="w-10 h-10 rounded-full bg-light-on-primary/20 flex items-center justify-center shrink-0">
                <span
                  className="material-symbols-outlined material-symbols-filled text-title-lg"
                  aria-hidden="true"
                >
                  mic
                </span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg truncate">พูดบันทึก AI</span>
                <span className="font-body text-body-sm text-light-on-primary/90 truncate">
                  แยกหมวดให้อัตโนมัติ
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('record')}
              className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant/60 rounded-xl p-gutter-md shadow-sm flex items-center gap-gutter-sm text-left hover:bg-light-surface-container-low transition-colors duration-150 active:scale-[0.98]"
            >
              <span className="w-10 h-10 rounded-full bg-light-primary-container/20 text-light-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  document_scanner
                </span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg truncate">สแกนบิล</span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  อ่านยอด + VAT ทันที
                </span>
              </div>
            </button>
          </section>
        </div>

        <div className="flex flex-col gap-gutter-md">
          {/* Top Expense Categories */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                สัดส่วนรายจ่ายเดือนนี้
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-gutter-xs text-light-primary hover:underline"
              >
                <span className="font-label text-label-md whitespace-nowrap">วางแผน &amp; งบประมาณ</span>
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface">
                    ต้นทุนสินค้าและวัตถุดิบ
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(formatTHB(categoryTotals.cogs, false), privacyMode)} ({pctCogs}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-primary"
                    style={{ width: `${Math.min(100, pctCogs)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface">
                    ค่าโฆษณาและสาธารณูปโภค
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(formatTHB(categoryTotals.adsAndUtil, false), privacyMode)} ({pctAds}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.min(100, pctAds)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface">
                    ค่าอาหารและใช้จ่ายส่วนตัว
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(formatTHB(categoryTotals.personalFood, false), privacyMode)} ({pctPersonal}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-secondary"
                    style={{ width: `${Math.min(100, pctPersonal)}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Recent Transactions */}
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">รายการบันทึกล่าสุด</h2>
              <button
                type="button"
                onClick={() => onNavigate('ledger')}
                className="font-label text-label-md text-light-primary hover:underline"
              >
                ดูทั้งหมด
              </button>
            </div>

            <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 shadow-sm divide-y divide-light-outline-variant/40">
              {filteredRecent.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onSelectTransaction(tx.id)}
                  className="w-full p-gutter-md flex items-center justify-between gap-gutter-sm text-left hover:bg-light-surface-container-low/60 transition-colors first:rounded-t-xl last:rounded-b-xl"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${tx.iconColorClass}`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {tx.icon}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface truncate">
                        {tx.title}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {tx.subtitle}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-mono-md tabular-nums shrink-0 ${
                      tx.type === 'income' ? 'text-light-tertiary' : 'text-light-error'
                    }`}
                  >
                    {maskMoneyDisplay(
                      `${tx.type === 'income' ? '+' : '-'}${formatTHB(tx.amountTHB)}`,
                      privacyMode
                    )}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
