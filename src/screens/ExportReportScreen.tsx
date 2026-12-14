import React, { useState } from 'react';
import { Transaction } from '../types';
import { formatTHB } from '../utils/thaiParser';
import { maskMoneyDisplay, sanitizeCsvCell } from '../utils/security';

interface ExportReportScreenProps {
  monthlySummary: { income: number; expense: number; net: number };
  transactions: Transaction[];
  privacyMode: boolean;
  onProtectedAction: (reason: string, action: () => void) => void;
  onShowToast: (msg: string) => void;
}

const PERIOD_BASE = {
  month: {
    title: 'กำไรสุทธิประจำเดือน ธ.ค. 2569',
    net: 38450,
    income: 84200,
    expense: 45750,
    vat: '฿2,688.00',
    count: 128,
  },
  quarter: {
    title: 'กำไรสุทธิไตรมาส 4/2569 (ต.ค.-ธ.ค.)',
    net: 112840,
    income: 248600,
    expense: 135760,
    vat: '฿7,890.00',
    count: 384,
  },
  year: {
    title: 'กำไรสุทธิสะสมทั้งปี 2569',
    net: 426500,
    income: 964200,
    expense: 537700,
    vat: '฿29,850.00',
    count: 1420,
  },
};

export const ExportReportScreen: React.FC<ExportReportScreenProps> = ({
  monthlySummary,
  transactions,
  privacyMode,
  onProtectedAction,
  onShowToast,
}) => {
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [includePL, setIncludePL] = useState(true);
  const [includeVAT, setIncludeVAT] = useState(true);
  const [includeJournal, setIncludeJournal] = useState(true);
  const [exportReady, setExportReady] = useState(false);

  const deltaIncome = monthlySummary.income - 84200;
  const deltaExpense = monthlySummary.expense - 45750;
  const deltaCount = Math.max(0, transactions.length - 5);

  const base = PERIOD_BASE[period];
  const income = base.income + deltaIncome;
  const expense = base.expense + deltaExpense;
  const net = income - expense;
  const count = base.count + deltaCount;

  const handlePrepareReport = () => {
    setExportReady(true);
    onShowToast('จัดเตรียมชุดรายงานประจำงวดเรียบร้อยค่ะ!');
  };

  const performDownloadCSV = () => {
    const header = [
      'วันที่',
      'รายการ',
      'ประเภท',
      'สมุดบัญชี',
      'บัญชีธนาคาร',
      'จำนวนเงิน (THB)',
    ]
      .map(sanitizeCsvCell)
      .join(',') + '\n';
    const rows = transactions
      .map((t) =>
        [
          sanitizeCsvCell(t.dateLabel),
          sanitizeCsvCell(t.title),
          sanitizeCsvCell(t.type === 'income' ? 'รายรับ' : 'รายจ่าย'),
          sanitizeCsvCell(t.scope === 'shop' ? 'ร้านค้า' : 'ส่วนตัว'),
          sanitizeCsvCell(t.accountLabel),
          String(t.type === 'income' ? t.amountTHB : -t.amountTHB),
        ].join(',')
      )
      .join('\n');
    const csvContent = '\uFEFF' + header + rows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `MeeTung_Report_${period}_2569.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast('ดาวน์โหลดไฟล์ตารางบัญชี CSV แบบปลอดภัยแล้วค่ะ!');
  };

  const handleDownloadCSV = () => {
    onProtectedAction('ยืนยันรหัส PIN เพื่อดาวน์โหลดรายงานบัญชี CSV', performDownloadCSV);
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Period Selector Tabs */}
      <div className="w-full lg:max-w-md">
        <div
          role="tablist"
          aria-label="เลือกช่วงเวลารายงาน"
          className="grid grid-cols-3 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
        >
          {(
            [
              { key: 'month', label: 'ธ.ค. 2569' },
              { key: 'quarter', label: 'ไตรมาส 4' },
              { key: 'year', label: 'ทั้งปี 2569' },
            ] as const
          ).map((tab) => {
            const active = period === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setPeriod(tab.key);
                  setExportReady(false);
                }}
                className={`py-gutter-xs px-gutter-sm rounded-full transition-colors duration-150 ${
                  active
                    ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span className="font-label text-label-md whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
        {/* Financial Statement Summary Card */}
        <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant">
                {base.title}
              </span>
              <p className="font-display text-display-lg-mobile text-light-primary tabular-nums">
                {maskMoneyDisplay(`${net >= 0 ? '+' : '-'}${formatTHB(net)}`, privacyMode)}
              </p>
            </div>
            <span className="w-10 h-10 rounded-full bg-light-primary-container/25 text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                analytics
              </span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                รายรับรวม
              </span>
              <span className="font-mono text-title-md text-light-primary tabular-nums">
                {maskMoneyDisplay(`+${formatTHB(income)}`, privacyMode)}
              </span>
            </div>
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                รายจ่ายรวม
              </span>
              <span className="font-mono text-title-md text-light-error tabular-nums">
                {maskMoneyDisplay(`-${formatTHB(expense)}`, privacyMode)}
              </span>
            </div>
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                ภาษีขาย - ภาษีซื้อ
              </span>
              <span className="font-mono text-mono-md text-light-tertiary tabular-nums">
                {maskMoneyDisplay(base.vat, privacyMode)}
              </span>
            </div>
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                จำนวนบิลทั้งหมด
              </span>
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                {count.toLocaleString('en-US')} รายการ
              </span>
            </div>
          </div>
        </section>

        {/* Document Package Selection */}
        <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface">
            เลือกชุดเอกสารสำหรับนักบัญชี
          </h2>

          <label className="bg-light-surface-container-low rounded-lg p-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-primary"
                aria-hidden="true"
              >
                description
              </span>
              <div>
                <p className="font-title text-title-md text-light-on-surface">
                  งบกำไรขาดทุนเบื้องต้น
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  แยกบัญชีร้านค้าและส่วนตัวชัดเจน
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={includePL}
              onChange={(e) => setIncludePL(e.target.checked)}
              className="w-5 h-5 rounded text-light-primary focus:ring-light-primary border-light-outline-variant"
            />
          </label>

          <label className="bg-light-surface-container-low rounded-lg p-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-tertiary"
                aria-hidden="true"
              >
                receipt_long
              </span>
              <div>
                <p className="font-title text-title-md text-light-on-surface">
                  รายงานภาษีซื้อ-ขาย (ภ.พ.30)
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  รวมใบกำกับภาษีที่สแกนแล้วทั้งหมด
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={includeVAT}
              onChange={(e) => setIncludeVAT(e.target.checked)}
              className="w-5 h-5 rounded text-light-primary focus:ring-light-primary border-light-outline-variant"
            />
          </label>

          <label className="bg-light-surface-container-low rounded-lg p-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-secondary"
                aria-hidden="true"
              >
                table_view
              </span>
              <div>
                <p className="font-title text-title-md text-light-on-surface">
                  สมุดรายวันรับ-จ่าย (ตารางบัญชี)
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  เรียงตามวันที่พร้อมหมายเหตุ AI
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={includeJournal}
              onChange={(e) => setIncludeJournal(e.target.checked)}
              className="w-5 h-5 rounded text-light-primary focus:ring-light-primary border-light-outline-variant"
            />
          </label>

          {exportReady && (
            <div className="bg-light-primary-container/25 text-light-on-primary-container rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-start gap-gutter-xs">
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-body text-body-sm">
                  จัดเตรียมชุดรายงานประจำงวดเรียบร้อยแล้วค่ะ สามารถส่งต่อให้สำนักงานบัญชีได้ทันที
                </span>
              </div>
              <button
                type="button"
                onClick={handleDownloadCSV}
                className="self-start inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest text-light-primary border border-light-primary/30 px-gutter-md py-gutter-xs rounded-full font-label text-label-md hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  download
                </span>
                <span>ดาวน์โหลดไฟล์ CSV</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrepareReport}
            disabled={!includePL && !includeVAT && !includeJournal}
            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm hover:bg-light-on-primary-container transition-colors duration-150 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              send
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">
              สร้างชุดรายงานส่งนักบัญชี
            </span>
          </button>
        </section>
      </div>
    </div>
  );
};
