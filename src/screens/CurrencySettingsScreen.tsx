import React, { useState } from 'react';
import { CurrencyRate } from '../types';
import { formatTHB } from '../utils/thaiParser';

interface CurrencySettingsScreenProps {
  baseCurrency: 'THB' | 'USD' | 'SGD';
  fxMode: 'auto' | 'custom';
  fxRates: CurrencyRate[];
  onSaveSettings: (
    baseCurrency: 'THB' | 'USD' | 'SGD',
    fxMode: 'auto' | 'custom',
    fxRates: CurrencyRate[]
  ) => void;
  onShowToast: (msg: string) => void;
}

export const CurrencySettingsScreen: React.FC<CurrencySettingsScreenProps> = ({
  baseCurrency,
  fxMode,
  fxRates,
  onSaveSettings,
  onShowToast,
}) => {
  const [localBase, setLocalBase] = useState<'THB' | 'USD' | 'SGD'>(baseCurrency);
  const [localMode, setLocalMode] = useState<'auto' | 'custom'>(fxMode);
  const [localRates, setLocalRates] = useState<CurrencyRate[]>(fxRates);
  const [calcAmount, setCalcAmount] = useState('100');
  const [calcCode, setCalcCode] = useState<'USD' | 'JPY' | 'EUR' | 'CNY'>('USD');

  const selectedRate = localRates.find((r) => r.code === calcCode)?.rateToTHB ?? 34.5;
  const calcResultTHB = (parseFloat(calcAmount) || 0) * selectedRate;

  const handleRateChange = (code: CurrencyRate['code'], val: string) => {
    const parsed = parseFloat(val);
    setLocalRates((prev) =>
      prev.map((r) => (r.code === code ? { ...r, rateToTHB: Number.isNaN(parsed) ? 0 : parsed } : r))
    );
  };

  const handleSave = () => {
    onSaveSettings(localBase, localMode, localRates);
    onShowToast('บันทึกการตั้งค่าสกุลเงินและเรทเงินเรียบร้อยค่ะ!');
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
        <div className="flex flex-col gap-gutter-md">
          {/* Base Currency Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined material-symbols-filled text-title-md text-accent"
                  aria-hidden="true"
                >
                  stars
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  สกุลเงินหลักของสมุดบัญชี
                </h2>
              </div>
              <span className="inline-flex items-center bg-accent/20 text-light-on-surface px-gutter-sm py-gutter-xs rounded-full border border-accent/40 shrink-0">
                <span className="font-label text-label-md whitespace-nowrap">ค่าเริ่มต้น</span>
              </span>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm bg-light-surface-container-low rounded-lg p-gutter-sm border border-light-outline-variant/40">
              <div className="flex flex-col">
                <span className="font-title text-title-md text-light-on-surface">
                  {localBase === 'THB'
                    ? 'THB — บาทไทย (฿)'
                    : localBase === 'USD'
                    ? 'USD — ดอลลาร์สหรัฐ ($)'
                    : 'SGD — ดอลลาร์สิงคโปร์ (S$)'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  ใช้คำนวณยอดรวมและรายงานภาษี
                </span>
              </div>
              <select
                aria-label="เลือกสกุลเงินหลัก"
                value={localBase}
                onChange={(e) => setLocalBase(e.target.value as 'THB' | 'USD' | 'SGD')}
                className="rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md px-gutter-md py-gutter-xs"
              >
                <option value="THB">THB (฿)</option>
                <option value="USD">USD ($)</option>
                <option value="SGD">SGD (S$)</option>
              </select>
            </div>
          </section>

          {/* Quick FX Calculator Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span
                className="material-symbols-outlined text-title-md text-light-primary"
                aria-hidden="true"
              >
                calculate
              </span>
              <h2 className="font-title text-title-md text-light-on-surface">
                ลองคำนวณแปลงเรทเงินด่วน
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm items-center">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="calc-amount"
                  className="font-label text-label-md text-light-on-surface-variant"
                >
                  จำนวนเงินต่างประเทศ
                </label>
                <input
                  id="calc-amount"
                  type="number"
                  value={calcAmount}
                  onChange={(e) => setCalcAmount(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-mono text-mono-md tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="calc-currency"
                  className="font-label text-label-md text-light-on-surface-variant"
                >
                  สกุลเงิน
                </label>
                <select
                  id="calc-currency"
                  value={calcCode}
                  onChange={(e) => setCalcCode(e.target.value as 'USD' | 'JPY' | 'EUR' | 'CNY')}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm text-light-on-surface font-label text-label-lg"
                >
                  <option value="USD">USD (ดอลลาร์)</option>
                  <option value="JPY">JPY (เยน)</option>
                  <option value="EUR">EUR (ยูโร)</option>
                  <option value="CNY">CNY (หยวน)</option>
                </select>
              </div>
            </div>

            <div className="bg-accent/15 border border-accent/40 rounded-lg p-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface">
                คิดเป็นเงินบาทไทยประมาณ:
              </span>
              <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                {formatTHB(calcResultTHB)}
              </span>
            </div>
          </section>

          {/* Exchange Rate Update Mode */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface">
              วิธีอัปเดตอัตราแลกเปลี่ยน
            </h2>

            <div className="w-full">
              <div
                role="tablist"
                aria-label="โหมดอัปเดตเรทเงิน"
                className="grid grid-cols-2 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
              >
                <button
                  role="tab"
                  type="button"
                  aria-selected={localMode === 'auto'}
                  onClick={() => setLocalMode('auto')}
                  className={`py-gutter-xs px-gutter-sm rounded-full transition-colors duration-150 ${
                    localMode === 'auto'
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="font-label text-label-md whitespace-nowrap">อัตโนมัติทุกวัน</span>
                </button>
                <button
                  role="tab"
                  type="button"
                  aria-selected={localMode === 'custom'}
                  onClick={() => setLocalMode('custom')}
                  className={`py-gutter-xs px-gutter-sm rounded-full transition-colors duration-150 ${
                    localMode === 'custom'
                      ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="font-label text-label-md whitespace-nowrap">กำหนดเรทเอง</span>
                </button>
              </div>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              {localMode === 'auto'
                ? 'ระบบดึงอัตราแลกเปลี่ยนอ้างอิงอัตโนมัติทุกเช้าเวลา 09:00 น. เพื่อความแม่นยำในการลงบัญชี'
                : 'โหมดกำหนดเอง: แตะที่ตัวเลขเรทเงินด้านล่างเพื่อแก้ไขตามเรทที่ใช้จริงได้เลยค่ะ'}
            </p>
          </section>
        </div>

        {/* Right Column: Tracked Currencies List + Save Button */}
        <div className="flex flex-col gap-gutter-md">
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                เรทเงินสกุลหลักที่ใช้บ่อย
              </h2>
              <span className="font-label text-label-md text-light-primary">
                เทียบ 1 หน่วยต่อ THB
              </span>
            </div>

            <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 shadow-sm divide-y divide-light-outline-variant/40">
              {localRates.map((rate) => (
                <div
                  key={rate.code}
                  className="p-gutter-md flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`w-10 h-10 rounded-full font-mono text-mono-md flex items-center justify-center shrink-0 ${
                        rate.isPrimary
                          ? 'bg-accent/20 text-light-on-surface border border-accent/40'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {rate.code}
                    </span>
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">{rate.name}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {rate.usageNote}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <input
                      type="number"
                      step={rate.step}
                      value={rate.rateToTHB}
                      readOnly={localMode === 'auto'}
                      onChange={(e) => handleRateChange(rate.code, e.target.value)}
                      aria-label={`เรทเงิน ${rate.code}`}
                      className={`w-24 text-right rounded-lg border px-gutter-sm py-gutter-xs font-mono text-mono-md tabular-nums ${
                        localMode === 'custom'
                          ? 'bg-light-surface-container-lowest border-light-primary text-light-on-surface'
                          : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm transition-colors duration-150 hover:bg-light-on-primary-container active:scale-95"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              check_circle
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">
              บันทึกการตั้งค่าเรทเงิน
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
