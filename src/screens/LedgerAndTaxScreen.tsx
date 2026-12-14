import React, { useState } from 'react';
import { ScreenId, Transaction } from '../types';
import { formatTHB } from '../utils/thaiParser';
import { maskMoneyDisplay } from '../utils/security';

interface LedgerAndTaxScreenProps {
  transactions: Transaction[];
  privacyMode: boolean;
  onSelectTransaction: (txId: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const LedgerAndTaxScreen: React.FC<LedgerAndTaxScreenProps> = ({
  transactions,
  privacyMode,
  onSelectTransaction,
  onNavigate,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');

  const filtered = transactions.filter((tx) =>
    filterType === 'all' ? true : tx.type === filterType
  );
  const todayTxs = filtered.filter((tx) => tx.dateGroup === 'today');
  const yesterdayTxs = filtered.filter((tx) => tx.dateGroup !== 'today');

  const deductibleTotal =
    42100 +
    transactions
      .filter(
        (t) =>
          t.type === 'expense' &&
          t.scope === 'shop' &&
          !['tx-1', 'tx-2', 'tx-3', 'tx-4', 'tx-5'].includes(t.id)
      )
      .reduce((sum, t) => sum + t.amountTHB, 0);

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
        {/* Left: Tax Readiness Summary Card */}
        <section className="lg:col-span-5 bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant">
                สรุปความพร้อมภาษี ปี 2569
              </span>
              <h1 className="font-headline text-headline-sm text-light-on-surface">
                ประหยัดภาษีได้ ≈{' '}
                {maskMoneyDisplay(
                  `฿${Math.round(deductibleTotal * 0.15).toLocaleString('en-US')}`,
                  privacyMode
                )}
              </h1>
            </div>
            <span className="inline-flex items-center gap-gutter-xs bg-accent/20 text-light-on-surface px-gutter-sm py-gutter-xs rounded-full border border-accent/40 shrink-0">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                verified
              </span>
              <span className="font-label text-label-md whitespace-nowrap">บิลครบ 94%</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant">
                กันเงินสำรองภาษี
              </span>
              <span className="font-title text-title-md text-light-on-surface tabular-nums">
                {maskMoneyDisplay('฿18,450.00', privacyMode)}
              </span>
            </div>
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant">
                ต้นทุนหักภาษีได้
              </span>
              <span className="font-title text-title-md text-light-tertiary tabular-nums">
                {maskMoneyDisplay(formatTHB(deductibleTotal), privacyMode)}
              </span>
            </div>
          </div>

          <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-title-md text-light-primary shrink-0"
              aria-hidden="true"
            >
              description
            </span>
            <p className="font-body text-body-sm text-light-on-surface text-pretty">
              บิลที่สแกนและเสียงที่บันทึกถูกจัดหมวดหมู่ตามมาตรฐานบัญชี พร้อมส่งออกให้นักบัญชีหรือยื่นภาษีได้ทันทีค่ะ
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('export')}
            className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm hover:bg-light-on-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              summarize
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">
              ส่งออกรายงานบัญชี &amp; ภ.พ.30
            </span>
          </button>
        </section>

        {/* Right: Filter Tabs + Ledger Entries */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          {/* Filter Tabs */}
          <div className="w-full">
            <div
              role="tablist"
              aria-label="กรองประเภทรายการ"
              className="grid grid-cols-3 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
            >
              {(
                [
                  { key: 'all', label: 'ทั้งหมด' },
                  { key: 'income', label: 'รายรับ' },
                  { key: 'expense', label: 'รายจ่าย' },
                ] as const
              ).map((tab) => {
                const active = filterType === tab.key;
                return (
                  <button
                    key={tab.key}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setFilterType(tab.key)}
                    className={`py-gutter-xs px-gutter-sm rounded-full transition-colors duration-150 ${
                      active
                        ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span className="font-label text-label-md whitespace-nowrap">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ledger Entries: Today */}
          {todayTxs.length > 0 && (
            <section className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm px-gutter-xs">
                <h2 className="font-label text-label-lg text-light-on-surface">
                  วันนี้ • 14 ธ.ค. 2569
                </h2>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  {todayTxs.length} รายการ
                </span>
              </div>

              <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 shadow-sm divide-y divide-light-outline-variant/40">
                {todayTxs.map((tx) => (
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
          )}

          {/* Ledger Entries: Yesterday */}
          {yesterdayTxs.length > 0 && (
            <section className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm px-gutter-xs">
                <h2 className="font-label text-label-lg text-light-on-surface">
                  เมื่อวาน • 13 ธ.ค. 2569
                </h2>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  {yesterdayTxs.length} รายการ
                </span>
              </div>

              <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 shadow-sm divide-y divide-light-outline-variant/40">
                {yesterdayTxs.map((tx) => (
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
          )}
        </div>
      </div>
    </div>
  );
};
