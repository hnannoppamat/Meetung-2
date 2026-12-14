import React, { useState } from 'react';
import { AccountScope, BankAccount, CurrencyCode, CurrencyRate, ScopeFilter } from '../types';
import { formatTHB } from '../utils/thaiParser';
import { maskMoneyDisplay } from '../utils/security';

interface BankAccountsScreenProps {
  accounts: BankAccount[];
  fxRates: CurrencyRate[];
  privacyMode: boolean;
  onAddAccount: (account: Omit<BankAccount, 'id'>) => void;
  onShowToast: (msg: string) => void;
}

export const BankAccountsScreen: React.FC<BankAccountsScreenProps> = ({
  accounts,
  fxRates,
  privacyMode,
  onAddAccount,
  onShowToast,
}) => {
  const [filterScope, setFilterScope] = useState<ScopeFilter>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [bankName, setBankName] = useState('กรุงเทพ (BBL)');
  const [digits, setDigits] = useState('5589');
  const [scope, setScope] = useState<AccountScope>('shop');
  const [currency, setCurrency] = useState<CurrencyCode>('THB');
  const [balanceInput, setBalanceInput] = useState('15000');

  const getRateToTHB = (cur: CurrencyCode): number => {
    if (cur === 'THB') return 1;
    if (cur === 'SGD') return 25.6;
    const found = fxRates.find((r) => r.code === cur);
    return found ? found.rateToTHB : 1;
  };

  const toTHB = (acc: BankAccount) => acc.balance * getRateToTHB(acc.currency);

  const shopSubtotal = accounts
    .filter((a) => a.scope === 'shop')
    .reduce((sum, a) => sum + toTHB(a), 0);
  const personalSubtotal = accounts
    .filter((a) => a.scope === 'personal')
    .reduce((sum, a) => sum + toTHB(a), 0);
  const totalBalance = shopSubtotal + personalSubtotal;

  const visibleAccounts = accounts.filter((a) =>
    filterScope === 'all' ? true : a.scope === filterScope
  );

  const usdRate = fxRates.find((r) => r.code === 'USD')?.rateToTHB ?? 34.5;
  const jpyRate100 = (fxRates.find((r) => r.code === 'JPY')?.rateToTHB ?? 0.231) * 100;
  const eurRate = fxRates.find((r) => r.code === 'EUR')?.rateToTHB ?? 37.2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(balanceInput) || 0;
    onAddAccount({
      name: bankName,
      subtitle: 'บัญชีเพิ่มใหม่',
      digits: digits || '0000',
      scope,
      currency,
      balance: num,
      icon: bankName.includes('เงินสด') ? 'payments' : 'account_balance',
      tintClass:
        scope === 'shop'
          ? 'bg-light-tertiary-container/20 text-light-tertiary'
          : 'bg-light-secondary-container/40 text-light-secondary',
    });
    setIsAddOpen(false);
    onShowToast(`เพิ่มบัญชี ${bankName} เรียบร้อยค่ะ!`);
  };

  const currencySymbol = (cur: CurrencyCode) => {
    if (cur === 'THB') return '฿';
    if (cur === 'USD') return '$';
    if (cur === 'JPY' || cur === 'CNY') return '¥';
    if (cur === 'EUR') return '€';
    return 'S$';
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
        {/* Left Column: Summary + FX Strip */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          {/* Total Balance & Add Account Hero Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  ยอดรวมทุกบัญชี (เทียบเท่า THB)
                </span>
                <h1 className="font-display text-display-lg-mobile text-light-on-surface tabular-nums">
                  {maskMoneyDisplay(formatTHB(totalBalance), privacyMode)}
                </h1>
              </div>
              <span className="inline-flex items-center gap-gutter-xs bg-light-tertiary-container/20 text-light-tertiary px-gutter-sm py-gutter-xs rounded-full shrink-0">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  account_balance
                </span>
                <span className="font-label text-label-md whitespace-nowrap">
                  {accounts.length} บัญชี
                </span>
              </span>
            </div>

            {/* Shop vs Personal Breakdown */}
            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-body-md text-light-primary"
                    aria-hidden="true"
                  >
                    storefront
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    บัญชีร้านค้า
                  </span>
                </div>
                <span className="font-title text-title-md text-light-on-surface tabular-nums">
                  {maskMoneyDisplay(formatTHB(shopSubtotal), privacyMode)}
                </span>
              </div>

              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-body-md text-light-tertiary"
                    aria-hidden="true"
                  >
                    person
                  </span>
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    บัญชีส่วนตัว
                  </span>
                </div>
                <span className="font-title text-title-md text-light-on-surface tabular-nums">
                  {maskMoneyDisplay(formatTHB(personalSubtotal), privacyMode)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm transition-colors duration-150 hover:bg-light-on-primary-container active:scale-95"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add_circle
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">
                เพิ่มบัญชีธนาคารใหม่
              </span>
            </button>
          </section>

          {/* Live Currency Exchange Rates Strip */}
          <section className="bg-light-surface-container-low rounded-xl p-gutter-md border border-light-outline-variant/40 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined text-title-md text-light-primary"
                  aria-hidden="true"
                >
                  currency_exchange
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  เรทเงินอัปเดตวันนี้
                </h2>
              </div>
              <span className="font-label text-label-md text-light-on-surface-variant">
                อ้างอิง THB
              </span>
            </div>

            <div className="grid grid-cols-3 gap-gutter-xs">
              <div className="bg-light-surface-container-lowest rounded-lg p-gutter-sm flex flex-col gap-gutter-xs border border-light-outline-variant/40">
                <span className="font-label text-label-md text-light-on-surface-variant">USD</span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ฿{usdRate.toFixed(2)}
                </span>
              </div>
              <div className="bg-light-surface-container-lowest rounded-lg p-gutter-sm flex flex-col gap-gutter-xs border border-light-outline-variant/40">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  JPY (100)
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ฿{jpyRate100.toFixed(2)}
                </span>
              </div>
              <div className="bg-light-surface-container-lowest rounded-lg p-gutter-sm flex flex-col gap-gutter-xs border border-light-outline-variant/40">
                <span className="font-label text-label-md text-light-on-surface-variant">EUR</span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ฿{eurRate.toFixed(2)}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Filter Tabs + Account List */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          {/* Account Scope Filter Tabs */}
          <div className="w-full">
            <div
              role="tablist"
              aria-label="กรองตามประเภทบัญชี"
              className="grid grid-cols-3 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
            >
              {(
                [
                  { key: 'all', label: 'ทั้งหมด' },
                  { key: 'shop', label: 'ร้านค้า' },
                  { key: 'personal', label: 'ส่วนตัว' },
                ] as const
              ).map((tab) => {
                const active = filterScope === tab.key;
                return (
                  <button
                    key={tab.key}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setFilterScope(tab.key)}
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

          {/* Bank Accounts List */}
          <section aria-label="รายการบัญชีธนาคาร" className="flex flex-col gap-gutter-sm">
            {visibleAccounts.map((acc) => {
              const isShop = acc.scope === 'shop';
              const thbValue = toTHB(acc);
              return (
                <article
                  key={acc.id}
                  className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm"
                >
                  <header className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${acc.tintClass}`}
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          {acc.icon}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-title text-title-md text-light-on-surface">
                          {acc.name}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                          {acc.subtitle} •••• {acc.digits}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full ${
                        isShop
                          ? 'bg-light-primary-container/20 text-light-primary'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      <span className="font-label text-label-md whitespace-nowrap">
                        {isShop ? 'ร้านค้า' : 'ส่วนตัว'}
                      </span>
                    </span>
                  </header>
                  <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/30">
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {acc.isPrimaryQR
                        ? 'บัญชีหลักรับสแกน QR'
                        : acc.currency !== 'THB'
                        ? `≈ ${maskMoneyDisplay(formatTHB(thbValue), privacyMode)} THB`
                        : `สกุลเงิน ${acc.currency}`}
                    </span>
                    <span
                      className={`font-title text-title-lg tabular-nums ${
                        isShop ? 'text-light-tertiary' : 'text-light-on-surface'
                      }`}
                    >
                      {maskMoneyDisplay(
                        `${currencySymbol(acc.currency)}${acc.balance.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}${acc.currency !== 'THB' ? ` ${acc.currency}` : ''}`,
                        privacyMode
                      )}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </div>

      {/* Add Bank Account Modal Sheet */}
      {isAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/40 flex items-end sm:items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest rounded-xl p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 id="modal-title" className="font-headline text-headline-sm text-light-on-surface">
                เพิ่มบัญชีธนาคารใหม่
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="bank-name" className="font-label text-label-md text-light-on-surface">
                  เลือกธนาคาร / กระเป๋าเงิน
                </label>
                <select
                  id="bank-name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-body text-body-md"
                >
                  <option value="กรุงเทพ (BBL)">กรุงเทพ (BBL)</option>
                  <option value="กรุงศรี (Krungsri)">กรุงศรี (Krungsri)</option>
                  <option value="ทีทีบี (TTB)">ทีทีบี (TTB)</option>
                  <option value="กสิกรไทย (KBank)">กสิกรไทย (KBank)</option>
                  <option value="ไทยพาณิชย์ (SCB)">ไทยพาณิชย์ (SCB)</option>
                  <option value="กระเป๋าเงินสด">กระเป๋าเงินสด</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="bank-digits"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    เลขท้าย 4 หลัก
                  </label>
                  <input
                    id="bank-digits"
                    type="text"
                    maxLength={4}
                    value={digits}
                    onChange={(e) => setDigits(e.target.value)}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-mono text-mono-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="bank-scope"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    ประเภทสมุด
                  </label>
                  <select
                    id="bank-scope"
                    value={scope}
                    onChange={(e) => setScope(e.target.value as AccountScope)}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-body text-body-md"
                  >
                    <option value="shop">บัญชีร้านค้า</option>
                    <option value="personal">บัญชีส่วนตัว</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="bank-currency"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    สกุลเงิน
                  </label>
                  <select
                    id="bank-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-body text-body-md"
                  >
                    <option value="THB">THB (บาท)</option>
                    <option value="USD">USD (ดอลลาร์)</option>
                    <option value="JPY">JPY (เยน)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="bank-balance"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    ยอดเงินเริ่มต้น
                  </label>
                  <input
                    id="bank-balance"
                    type="number"
                    step="0.01"
                    value={balanceInput}
                    onChange={(e) => setBalanceInput(e.target.value)}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-mono text-mono-md"
                  />
                </div>
              </div>

              <div className="pt-gutter-sm flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant"
                >
                  <span className="font-label text-label-lg">ยกเลิก</span>
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-on-primary-container"
                >
                  <span className="font-label text-label-lg">บันทึกบัญชีใหม่</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
