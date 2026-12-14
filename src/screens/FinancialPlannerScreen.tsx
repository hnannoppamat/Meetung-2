import React, { useState } from 'react';
import { FinancialGoal, ScopeFilter } from '../types';
import { formatTHB } from '../utils/thaiParser';
import { maskMoneyDisplay } from '../utils/security';

interface FinancialPlannerScreenProps {
  goals: FinancialGoal[];
  categoryTotals: {
    cogs: number;
    adsAndUtil: number;
    personalFood: number;
  };
  privacyMode: boolean;
  onAddGoal: (goal: Omit<FinancialGoal, 'id'>) => void;
  onShowToast: (msg: string) => void;
}

const SCOPE_PLANS: Record<
  ScopeFilter,
  {
    target: string;
    badge: string;
    progressPct: number;
    saved: string;
    remaining: string;
    incomeNum: number;
    tip: string;
  }
> = {
  all: {
    target: '฿15,000.00',
    badge: 'ออมแล้ว 74%',
    progressPct: 74,
    saved: 'ออมสะสมเดือนนี้ ฿11,100',
    remaining: 'อีก ฿3,900 ครบเป้า',
    incomeNum: 84200,
    tip: 'น้องมีตังค์แนะนำ: ลองแบ่งกำไรร้าน 15% เข้ากองทุนสำรองหมุนเวียน และกัน ฿4,210 ไว้จ่ายภาษีสิ้นปีนะคะ',
  },
  shop: {
    target: '฿10,000.00',
    badge: 'ออมแล้ว 80%',
    progressPct: 80,
    saved: 'ออมสะสมเดือนนี้ ฿8,000',
    remaining: 'อีก ฿2,000 ครบเป้า',
    incomeNum: 64400,
    tip: 'แผนร้านค้า: เดือนนี้กระแสเงินสดร้านแข็งแรงมาก สามารถกันงบซื้อเครื่องชงกาแฟเพิ่มได้ตามแผนค่ะ',
  },
  personal: {
    target: '฿5,000.00',
    badge: 'ออมแล้ว 62%',
    progressPct: 62,
    saved: 'ออมสะสมเดือนนี้ ฿3,100',
    remaining: 'อีก ฿1,900 ครบเป้า',
    incomeNum: 19800,
    tip: 'แผนส่วนตัว: แนะนำตั้งโอนอัตโนมัติเข้าบัญชีออมทรัพย์ทุกวันที่ 1 ของเดือน จะช่วยให้ถึงเป้าเร็วขึ้นค่ะ',
  },
};

const BUDGET_PRESETS = {
  balanced: { needs: 0.5, savings: 0.3, growth: 0.2 },
  saver: { needs: 0.4, savings: 0.4, growth: 0.2 },
  growth: { needs: 0.55, savings: 0.25, growth: 0.2 },
};

export const FinancialPlannerScreen: React.FC<FinancialPlannerScreenProps> = ({
  goals,
  categoryTotals,
  privacyMode,
  onAddGoal,
  onShowToast,
}) => {
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [preset, setPreset] = useState<'balanced' | 'saver' | 'growth'>('balanced');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalMonthly, setGoalMonthly] = useState('');

  const plan = SCOPE_PLANS[scope];
  const alloc = BUDGET_PRESETS[preset];

  const totalSpent =
    categoryTotals.cogs + categoryTotals.adsAndUtil + categoryTotals.personalFood;
  const totalBudget = 58000;
  const remainingBudget = totalBudget - totalSpent;

  const pctCogs = Math.round((categoryTotals.cogs / 28000) * 100);
  const pctAds = Math.round((categoryTotals.adsAndUtil / 14000) * 100);
  const pctPersonal = Math.round((categoryTotals.personalFood / 16000) * 100);

  const handleAddGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    const monthly = Number(goalMonthly);
    if (!goalName.trim() || !target || !monthly) return;

    const months = Math.max(1, Math.ceil(target / monthly));
    onAddGoal({
      title: goalName.trim(),
      monthlyAmount: monthly,
      monthsRemaining: months,
      savedAmount: 0,
      targetAmount: target,
      icon: 'savings',
      tintClass: 'bg-light-primary-container/25 text-light-primary',
      barClass: 'bg-light-primary',
      textClass: 'text-light-primary',
    });
    setGoalName('');
    setGoalTarget('');
    setGoalMonthly('');
    setIsModalOpen(false);
    onShowToast('เพิ่มเป้าหมายการเงินใหม่เรียบร้อยค่ะ!');
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Scope Switcher Tabs */}
      <div className="w-full lg:max-w-md">
        <div
          role="tablist"
          aria-label="เลือกแผนการเงิน"
          className="grid grid-cols-3 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
        >
          {(
            [
              { key: 'all', label: 'ทั้งหมด' },
              { key: 'shop', label: 'ร้านค้า' },
              { key: 'personal', label: 'ส่วนตัว' },
            ] as const
          ).map((tab) => {
            const active = scope === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setScope(tab.key)}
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
        <div className="flex flex-col gap-gutter-md">
          {/* Monthly Reserve & Savings Health Hero Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  เป้าหมายออม &amp; สำรองเดือนนี้
                </span>
                <p className="font-display text-display-lg-mobile text-light-primary tabular-nums">
                  {maskMoneyDisplay(plan.target, privacyMode)}
                </p>
              </div>
              <span className="inline-flex items-center gap-gutter-xs bg-light-primary-container/25 text-light-on-primary-container px-gutter-sm py-gutter-xs rounded-full shrink-0">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  savings
                </span>
                <span className="font-label text-label-md tabular-nums whitespace-nowrap">
                  {plan.badge}
                </span>
              </span>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <div className="w-full h-3 rounded-full bg-light-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-light-primary transition-all duration-150"
                  style={{ width: `${plan.progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {privacyMode ? 'ออมสะสมเดือนนี้ ฿••,•••' : plan.saved}
                </span>
                <span className="font-body text-body-sm text-light-primary tabular-nums">
                  {privacyMode ? 'อีก ฿••,••• ครบเป้า' : plan.remaining}
                </span>
              </div>
            </div>

            {/* AI Accountant Advice Callout */}
            <div className="bg-accent/15 border border-accent/40 rounded-lg p-gutter-sm flex items-start gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-tertiary shrink-0"
                aria-hidden="true"
              >
                lightbulb
              </span>
              <p className="font-body text-body-sm text-light-on-surface text-pretty">{plan.tip}</p>
            </div>
          </section>

          {/* Smart Budget Allocation Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                สูตรแบ่งเงินอัตโนมัติ
              </h2>
              <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                ฐาน {maskMoneyDisplay(formatTHB(plan.incomeNum, false), privacyMode)}
              </span>
            </div>

            {/* Preset Strategy Chips */}
            <div className="flex flex-wrap items-center gap-gutter-xs" role="group" aria-label="เลือกสูตรแบ่งเงิน">
              {(
                [
                  { key: 'balanced', label: 'สมดุล 50/30/20' },
                  { key: 'saver', label: 'เน้นออม 40/40/20' },
                  { key: 'growth', label: 'ขยายร้าน 55/25/20' },
                ] as const
              ).map((item) => {
                const active = preset === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPreset(item.key)}
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full transition-colors duration-150 ${
                      active
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    <span className="font-label text-label-md whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Allocation Bars */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface">
                    ต้นทุนร้าน &amp; ค่าใช้จ่ายจำเป็น
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(
                      formatTHB(Math.round(plan.incomeNum * alloc.needs), false),
                      privacyMode
                    )}{' '}
                    ({Math.round(alloc.needs * 100)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-primary"
                    style={{ width: `${alloc.needs * 100}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface">
                    เงินออม &amp; สำรองภาษี/ฉุกเฉิน
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(
                      formatTHB(Math.round(plan.incomeNum * alloc.savings), false),
                      privacyMode
                    )}{' '}
                    ({Math.round(alloc.savings * 100)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${alloc.savings * 100}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface">
                    ลงทุนต่อยอด &amp; ความสุขส่วนตัว
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(
                      formatTHB(Math.round(plan.incomeNum * alloc.growth), false),
                      privacyMode
                    )}{' '}
                    ({Math.round(alloc.growth * 100)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-secondary"
                    style={{ width: `${alloc.growth * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 3-Month Cashflow Forecast */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                คาดการณ์เงินคงเหลือ 3 เดือน
              </h2>
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                trending_up
              </span>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs items-center text-center">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  ม.ค. 70
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {maskMoneyDisplay('+฿41,200', privacyMode)}
                </span>
              </div>
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs items-center text-center">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  ก.พ. 70
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {maskMoneyDisplay('+฿43,800', privacyMode)}
                </span>
              </div>
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs items-center text-center">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  มี.ค. 70
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {maskMoneyDisplay('+฿46,500', privacyMode)}
                </span>
              </div>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-gutter-md">
          {/* Monthly Category Budgets Section */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col">
                <h2 className="font-title text-title-md text-light-on-surface">
                  งบประมาณรายหมวดเดือนนี้
                </h2>
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  ใช้ไป {maskMoneyDisplay(formatTHB(totalSpent, false), privacyMode)} / งบรวม{' '}
                  {maskMoneyDisplay(formatTHB(totalBudget, false), privacyMode)}
                </span>
              </div>
              <span className="inline-flex items-center gap-gutter-xs bg-light-secondary-container/25 text-light-secondary px-gutter-sm py-gutter-xs rounded-full shrink-0">
                <span className="font-label text-label-md tabular-nums whitespace-nowrap">
                  เหลือ {maskMoneyDisplay(formatTHB(Math.max(0, remainingBudget), false), privacyMode)}
                </span>
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    ต้นทุนสินค้าและวัตถุดิบ
                  </span>
                  <span className="inline-flex items-center bg-light-primary-container/25 text-light-on-primary-container px-gutter-sm py-gutter-xs rounded-full">
                    <span className="font-label text-label-sm whitespace-nowrap">
                      {pctCogs}% ปกติ
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-primary"
                    style={{ width: `${Math.min(100, pctCogs)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(formatTHB(categoryTotals.cogs, false), privacyMode)}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    งบที่ตั้งไว้ {maskMoneyDisplay('฿28,000', privacyMode)}
                  </span>
                </div>
              </div>

              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    ค่าโฆษณาและสาธารณูปโภค
                  </span>
                  <span className="inline-flex items-center bg-accent/25 text-light-tertiary px-gutter-sm py-gutter-xs rounded-full">
                    <span className="font-label text-label-sm whitespace-nowrap">
                      {pctAds}% ใกล้เต็มงบ
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.min(100, pctAds)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(formatTHB(categoryTotals.adsAndUtil, false), privacyMode)}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    งบที่ตั้งไว้ {maskMoneyDisplay('฿14,000', privacyMode)}
                  </span>
                </div>
              </div>

              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    ค่าอาหารและใช้จ่ายส่วนตัว
                  </span>
                  <span className="inline-flex items-center bg-light-secondary-container/25 text-light-secondary px-gutter-sm py-gutter-xs rounded-full">
                    <span className="font-label text-label-sm whitespace-nowrap">
                      {pctPersonal}% ปกติ
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-secondary"
                    style={{ width: `${Math.min(100, pctPersonal)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {maskMoneyDisplay(formatTHB(categoryTotals.personalFood, false), privacyMode)}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    งบที่ตั้งไว้ {maskMoneyDisplay('฿16,000', privacyMode)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Financial Goals Section */}
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                เป้าหมายการเงินของฉัน
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-xs rounded-full shadow-sm hover:bg-light-on-primary-container transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  add
                </span>
                <span className="font-label text-label-md whitespace-nowrap">เพิ่มเป้าหมาย</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {goals.map((g) => {
                const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
                return (
                  <article
                    key={g.id}
                    className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${g.tintClass}`}
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            {g.icon}
                          </span>
                        </span>
                        <div>
                          <h3 className="font-title text-title-md text-light-on-surface">
                            {g.title}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            เก็บเดือนละ {maskMoneyDisplay(formatTHB(g.monthlyAmount, false), privacyMode)} •{' '}
                            {g.dueLabel || `อีก ${g.monthsRemaining} เดือนครบ`}
                          </p>
                        </div>
                      </div>
                      <span className={`font-label text-label-md tabular-nums ${g.textClass}`}>
                        {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div
                        className={`h-full rounded-full ${g.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {maskMoneyDisplay(formatTHB(g.savedAmount, false), privacyMode)}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        เป้าหมาย {maskMoneyDisplay(formatTHB(g.targetAmount, false), privacyMode)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Add New Financial Goal Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-md border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 id="goal-modal-title" className="font-title text-title-lg text-light-on-surface">
                เพิ่มเป้าหมายการเงินใหม่
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleAddGoalSubmit} className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="goal-name-input"
                  className="font-label text-label-md text-light-on-surface"
                >
                  ชื่อเป้าหมาย
                </label>
                <input
                  id="goal-name-input"
                  type="text"
                  required
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="เช่น กองทุนแต่งร้านใหม่"
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="goal-target-input"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    ยอดเป้าหมาย (฿)
                  </label>
                  <input
                    id="goal-target-input"
                    type="number"
                    required
                    min={100}
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder="30000"
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="goal-monthly-input"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    ออมต่อเดือน (฿)
                  </label>
                  <input
                    id="goal-monthly-input"
                    type="number"
                    required
                    min={100}
                    value={goalMonthly}
                    onChange={(e) => setGoalMonthly(e.target.value)}
                    placeholder="3000"
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant"
                >
                  <span className="font-label text-label-lg">ยกเลิก</span>
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-on-primary-container"
                >
                  <span className="font-label text-label-lg">บันทึกเป้าหมาย</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
