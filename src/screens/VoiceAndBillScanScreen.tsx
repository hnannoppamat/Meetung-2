import React, { useEffect, useRef, useState } from 'react';
import { BankAccount, CurrencyRate, Transaction } from '../types';
import { RECEIPT_FALLBACK_URL, RECEIPT_HOTLINK_URL } from '../data/initialData';
import { formatTHB, ParsedVoiceEntry, parseThaiVoiceInput, VOICE_PRESETS } from '../utils/thaiParser';
import { ResilientImage } from '../components/ResilientImage';
import { validateReceiptFile } from '../utils/security';

interface VoiceAndBillScanScreenProps {
  accounts: BankAccount[];
  fxRates: CurrencyRate[];
  onSaveTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onShowToast: (msg: string) => void;
}

export const VoiceAndBillScanScreen: React.FC<VoiceAndBillScanScreenProps> = ({
  accounts,
  fxRates,
  onSaveTransaction,
  onShowToast,
}) => {
  const [mode, setMode] = useState<'voice' | 'scan'>('voice');
  const [isListening, setIsListening] = useState(true);
  const [parsed, setParsed] = useState<ParsedVoiceEntry>(VOICE_PRESETS.coffee);
  const [customText, setCustomText] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editCategory, setEditCategory] = useState(VOICE_PRESETS.coffee.category);
  const [editScope, setEditScope] = useState(VOICE_PRESETS.coffee.scope);
  const [editAccountId, setEditAccountId] = useState(VOICE_PRESETS.coffee.accountId);

  const [scanVendor, setScanVendor] = useState('บจก. สตาร์ คอฟฟี่ ซัพพลาย');
  const [scanAmount, setScanAmount] = useState(850);
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (scanPreviewUrl) {
        URL.revokeObjectURL(scanPreviewUrl);
      }
    };
  }, [scanPreviewUrl]);

  const handleToggleMic = () => {
    const next = !isListening;
    setIsListening(next);

    // Try Web Speech API if browser supports Thai speech recognition
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (next && typeof SpeechRec === 'function') {
      try {
        const rec = new (SpeechRec as new () => {
          lang: string;
          interimResults: boolean;
          onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          start: () => void;
        })();
        rec.lang = 'th-TH';
        rec.interimResults = false;
        rec.onresult = (event) => {
          const spoken = event.results[0]?.[0]?.transcript;
          if (spoken) {
            const result = parseThaiVoiceInput(spoken, fxRates);
            setParsed(result);
            setCustomText(spoken);
            onShowToast('ถอดเสียงภาษาไทยสำเร็จค่ะ!');
          }
        };
        rec.onerror = () => {
          // Graceful fallback to preset demo
        };
        rec.start();
      } catch {
        // Fallback silently
      }
    }
  };

  const handleSelectPreset = (key: 'coffee' | 'lunch' | 'income' | 'usd') => {
    const next = VOICE_PRESETS[key];
    setParsed(next);
    setEditCategory(next.category);
    setEditScope(next.scope);
    setEditAccountId(next.accountId);
  };

  const handleAnalyzeCustomText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    const result = parseThaiVoiceInput(customText, fxRates);
    setParsed(result);
    setEditCategory(result.category);
    setEditScope(result.scope);
    setEditAccountId(result.accountId);
    onShowToast('AI วิเคราะห์รายการจากข้อความเรียบร้อยค่ะ!');
  };

  const handleConfirmVoiceEntry = () => {
    const chosenAcc = accounts.find((a) => a.id === parsed.accountId);
    onSaveTransaction({
      title: parsed.title,
      subtitle: `${parsed.bankLabel} • ${parsed.scopeLabel}`,
      dateGroup: 'today',
      dateLabel: '14 ธ.ค. 2569',
      type: parsed.isIncome ? 'income' : 'expense',
      scope: parsed.scope,
      category: parsed.category,
      accountId: parsed.accountId,
      accountLabel: chosenAcc ? `${chosenAcc.name} ••${chosenAcc.digits}` : parsed.bankLabel,
      amountTHB: parsed.amountTHB,
      originalCurrency: parsed.originalCurrency,
      originalAmount: parsed.originalAmount,
      source: 'voice',
      icon: parsed.icon,
      iconColorClass: parsed.isIncome
        ? 'bg-light-tertiary-container/20 text-light-tertiary'
        : 'bg-light-primary-container/20 text-light-primary',
      aiNote: parsed.tip,
    });
    onShowToast('บันทึกเข้าสมุดบัญชีเรียบร้อยค่ะ!');
  };

  const handleConfirmBillEntry = () => {
    const vat = Math.round((scanAmount * 7) / 107 * 100) / 100;
    onSaveTransaction({
      title: 'เมล็ดกาแฟและอุปกรณ์ร้าน (จากบิล)',
      subtitle: `สแกนบิล • ${scanVendor}`,
      dateGroup: 'today',
      dateLabel: '14 ธ.ค. 2569',
      type: 'expense',
      scope: 'shop',
      category: 'ต้นทุนสินค้าและวัตถุดิบ',
      accountId: 'acc-kbank',
      accountLabel: 'กสิกรไทย ••4821',
      amountTHB: scanAmount,
      vatAmount: vat,
      hasReceipt: true,
      receiptVendor: scanVendor,
      taxInvoiceNo: 'INV-2026-8842',
      taxDeductible: true,
      source: 'scan',
      icon: 'document_scanner',
      iconColorClass: 'bg-light-primary-container/20 text-light-primary',
      aiNote: `ใบกำกับภาษีจาก ${scanVendor} สามารถใช้เคลมภาษีซื้อ ฿${vat.toFixed(2)} ได้ค่ะ`,
    });
    onShowToast('บันทึกข้อมูลจากบิลลงสมุดบัญชีแล้วค่ะ!');
  };

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateReceiptFile(file);
    if (!validation.valid) {
      onShowToast(validation.error || 'ไฟล์ไม่ถูกต้อง กรุณาเลือกรูปภาพใบเสร็จใหม่ค่ะ');
      e.target.value = '';
      return;
    }
    if (scanPreviewUrl) {
      URL.revokeObjectURL(scanPreviewUrl);
    }
    const url = URL.createObjectURL(file);
    setScanPreviewUrl(url);
    setScanVendor('ใบเสร็จอัปโหลดใหม่ (OCR AI)');
    setScanAmount(420);
    onShowToast('ตรวจสอบไฟล์ปลอดภัยและอ่านยอดเงินพร้อม VAT จากรูปสลิปเรียบร้อยค่ะ!');
  };

  const handleSaveCategoryEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenAcc = accounts.find((a) => a.id === editAccountId);
    setParsed((prev) => ({
      ...prev,
      category: editCategory,
      title: editCategory,
      scope: editScope,
      scopeLabel: editScope === 'shop' ? 'บัญชีร้านค้า' : 'บัญชีส่วนตัว',
      accountId: editAccountId,
      bankLabel: chosenAcc ? `${chosenAcc.name} ••${chosenAcc.digits}` : prev.bankLabel,
    }));
    setIsEditOpen(false);
    onShowToast('อัปเดตหมวดหมู่บัญชีเรียบร้อยค่ะ');
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Mode Switcher: Voice Record vs Bill Scan */}
      <div className="w-full lg:max-w-md">
        <div
          role="tablist"
          aria-label="โหมดบันทึกบัญชี"
          className="grid grid-cols-2 gap-gutter-xs bg-light-surface-container-high p-gutter-xs rounded-full"
        >
          <button
            role="tab"
            type="button"
            aria-selected={mode === 'voice'}
            onClick={() => setMode('voice')}
            className={`inline-flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-md rounded-full transition-colors duration-150 ${
              mode === 'voice'
                ? 'bg-light-primary text-light-on-primary shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              mic
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">พูดบันทึก</span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={mode === 'scan'}
            onClick={() => setMode('scan')}
            className={`inline-flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-md rounded-full transition-colors duration-150 ${
              mode === 'scan'
                ? 'bg-light-primary text-light-on-primary shadow-sm'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              document_scanner
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">สแกนบิล</span>
          </button>
        </div>
      </div>

      {/* PANEL 1: VOICE RECORDING & AI EXPENSE ANALYSIS */}
      {mode === 'voice' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
          {/* Voice Capture Hero Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col items-center text-center gap-gutter-md">
            <div className="flex flex-col items-center gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface text-balance">
                เล่าให้น้องมีตังค์ฟังได้เลยค่ะ
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                พูดเป็นภาษาไทยหรือบอกยอดเงินต่างประเทศ ระบบจะแยกประเภทบัญชีให้ทันที
              </p>
            </div>

            {/* Interactive Microphone Trigger */}
            <div className="relative flex items-center justify-center py-gutter-sm">
              {isListening && (
                <div
                  className="absolute w-24 h-24 rounded-full bg-light-primary-container/40 mic-pulse"
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label="แตะเพื่อพูดบันทึกรายการ"
                className="relative z-10 w-20 h-20 rounded-full bg-light-primary text-light-on-primary shadow-md flex items-center justify-center transition-transform duration-150 hover:bg-light-on-primary-container active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
              >
                <span
                  className="material-symbols-outlined material-symbols-filled text-display-lg-mobile"
                  aria-hidden="true"
                >
                  {isListening ? 'mic' : 'mic_off'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-gutter-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  isListening ? 'bg-light-tertiary' : 'bg-light-outline'
                }`}
              />
              <span className="font-label text-label-md text-light-primary">
                {isListening
                  ? 'กำลังฟัง... แตะเพื่อหยุดหรือลองตัวอย่างด้านล่าง'
                  : 'หยุดฟังชั่วคราว — แตะไมค์เพื่อพูดใหม่'}
              </span>
            </div>

            {/* Live Voice Transcript Bubble */}
            <div className="w-full bg-light-surface-container-low rounded-lg p-gutter-sm border border-light-outline-variant/40 text-left">
              <div className="flex items-center gap-gutter-xs mb-gutter-xs">
                <span
                  className="material-symbols-outlined text-body-md text-light-primary"
                  aria-hidden="true"
                >
                  graphic_eq
                </span>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  ข้อความจากเสียง:
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface text-balance">
                {parsed.transcript}
              </p>
            </div>

            {/* Optional Custom Text Input for Quick Testing */}
            <form onSubmit={handleAnalyzeCustomText} className="w-full flex gap-gutter-xs">
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="หรือพิมพ์บอกเช่น ซื้อนมเข้าร้าน 320 บาท"
                aria-label="พิมพ์ข้อความบันทึกรายการ"
                className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-xs font-body text-body-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
              <button
                type="submit"
                className="px-gutter-md py-gutter-xs rounded-full bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 whitespace-nowrap"
              >
                วิเคราะห์
              </button>
            </form>

            {/* Quick Example Chips */}
            <div className="w-full flex flex-col gap-gutter-xs text-left">
              <span className="font-label text-label-md text-light-on-surface-variant">
                ลองแตะตัวอย่างคำพูด:
              </span>
              <div className="flex flex-wrap gap-gutter-xs">
                {(
                  [
                    { key: 'coffee', label: 'ซื้อเมล็ดกาแฟ 850฿' },
                    { key: 'lunch', label: 'ข้าวกลางวัน 180฿' },
                    { key: 'income', label: 'รับเงินค่าออกแบบ 4,500฿' },
                    { key: 'usd', label: 'ค่าโฆษณา $25 USD' },
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => handleSelectPreset(chip.key)}
                    className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low text-light-on-surface border border-light-outline-variant px-gutter-sm py-gutter-xs rounded-full transition-colors duration-150 hover:bg-light-surface-container"
                  >
                    <span className="font-label text-label-md whitespace-nowrap">{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* AI Accountant Analysis Result Card */}
          <article className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/60 w-full flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <div className="inline-flex items-center gap-gutter-xs bg-light-tertiary-container/20 text-light-tertiary px-gutter-sm py-gutter-xs rounded-full w-fit">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-label text-label-md whitespace-nowrap">
                    AI วิเคราะห์หมวดหมู่ให้แล้วค่ะ
                  </span>
                </div>
                <h2 className="font-title text-title-lg text-light-on-surface">{parsed.title}</h2>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`font-headline text-headline-sm tabular-nums ${
                    parsed.isIncome ? 'text-light-tertiary' : 'text-light-error'
                  }`}
                >
                  {parsed.isIncome ? '+' : '-'}
                  {formatTHB(parsed.amountTHB)}
                </span>
                {parsed.fxNote && (
                  <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {parsed.fxNote}
                  </p>
                )}
              </div>
            </header>

            {/* Accountant Tip */}
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex items-start gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-primary shrink-0"
                aria-hidden="true"
              >
                lightbulb
              </span>
              <p className="font-body text-body-sm text-light-on-surface text-pretty">
                {parsed.tip}
              </p>
            </div>

            {/* Scope & Bank Account Selection Grid */}
            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  ประเภทสมุดบัญชี
                </span>
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-body-md text-light-primary"
                    aria-hidden="true"
                  >
                    {parsed.scope === 'shop' ? 'storefront' : 'person'}
                  </span>
                  <span className="font-label text-label-lg text-light-on-surface truncate">
                    {parsed.scopeLabel}
                  </span>
                </div>
              </div>

              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  {parsed.isIncome ? 'เข้าบัญชีธนาคาร' : 'ตัดจากบัญชีธนาคาร'}
                </span>
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-body-md text-light-tertiary"
                    aria-hidden="true"
                  >
                    account_balance
                  </span>
                  <span className="font-label text-label-lg text-light-on-surface truncate">
                    {parsed.bankLabel}
                  </span>
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/40">
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-low text-light-primary border border-light-outline-variant px-gutter-md py-gutter-sm rounded-full transition-colors duration-150 hover:bg-light-surface-container active:scale-95"
              >
                <span className="font-label text-label-lg whitespace-nowrap">แก้ไขหมวดหมู่</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmVoiceEntry}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm transition-colors duration-150 hover:bg-light-on-primary-container active:scale-95"
              >
                <span className="font-label text-label-lg whitespace-nowrap">ยืนยันลงบัญชี</span>
              </button>
            </footer>
          </article>
        </div>
      ) : (
        /* PANEL 2: BILL SCANNER & OCR ANALYSIS */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
          {/* Camera / Receipt Viewfinder Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-title text-title-md text-light-on-surface">
                  สแกนใบเสร็จ / สลิปโอนเงิน
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  AI อ่านยอดเงิน วันที่ และภาษีมูลค่าเพิ่มให้อัตโนมัติ
                </p>
              </div>
              <span className="inline-flex items-center gap-gutter-xs bg-light-tertiary-container/20 text-light-tertiary px-gutter-sm py-gutter-xs rounded-full shrink-0">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-label text-label-md whitespace-nowrap">อ่านบิลสำเร็จ</span>
              </span>
            </div>

            {/* Scanned Receipt Preview Frame */}
            <div className="relative rounded-lg overflow-hidden bg-light-surface-container-low border border-light-outline-variant/50">
              {scanPreviewUrl ? (
                <img
                  src={scanPreviewUrl}
                  alt="ใบเสร็จที่อัปโหลดใหม่"
                  className="w-full h-56 object-cover"
                />
              ) : (
                <ResilientImage
                  primarySrc={RECEIPT_HOTLINK_URL}
                  fallbackSrc={RECEIPT_FALLBACK_URL}
                  alt="ตัวอย่างใบเสร็จร้านค้าที่สแกนด้วยระบบ OCR"
                  className="w-full h-56 object-cover"
                />
              )}
              <div className="absolute bottom-gutter-sm left-gutter-sm right-gutter-sm bg-light-surface-container-lowest/95 rounded-md p-gutter-sm shadow-sm flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs min-w-0">
                  <span
                    className="material-symbols-outlined text-title-md text-light-primary shrink-0"
                    aria-hidden="true"
                  >
                    receipt_long
                  </span>
                  <span className="font-label text-label-md text-light-on-surface truncate">
                    {scanVendor}
                  </span>
                </div>
                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums shrink-0">
                  14 ธ.ค. 69
                </span>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleReceiptFileChange}
              className="hidden"
            />

            {/* Camera & Gallery Actions */}
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  onShowToast('เปิดกล้องสแกนบิลใหม่แล้วค่ะ');
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded-full shadow-sm transition-colors duration-150 hover:bg-light-on-primary-container active:scale-95"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  photo_camera
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">ถ่ายรูปบิล</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-surface-container-low text-light-primary border border-light-outline-variant px-gutter-md py-gutter-sm rounded-full transition-colors duration-150 hover:bg-light-surface-container active:scale-95"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  photo_library
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">อัลบั้มรูป</span>
              </button>
            </div>
          </section>

          {/* Extracted Bill Details Card */}
          <article className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/60 w-full flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-primary">ข้อมูลที่สแกนได้</span>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  ต้นทุนสินค้าและวัตถุดิบ
                </h3>
              </div>
              <div className="text-right">
                <span className="font-headline text-headline-sm text-light-error tabular-nums">
                  -{formatTHB(scanAmount)}
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  รวม VAT ฿{((scanAmount * 7) / 107).toFixed(2)}
                </p>
              </div>
            </header>

            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  เมล็ดกาแฟอาราบิก้า 2 ถุง
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ฿700.00
                </span>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  แก้วกระดาษ 100 ใบ
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ฿150.00
                </span>
              </div>
            </div>

            <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/40">
              <button
                type="button"
                onClick={handleConfirmBillEntry}
                className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm transition-colors duration-150 hover:bg-light-on-primary-container active:scale-95"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  check
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">
                  ยืนยันลงบัญชีจากบิล
                </span>
              </button>
            </footer>
          </article>
        </div>
      )}

      {/* Edit AI Category Modal */}
      {isEditOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-ai-cat-title"
          className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-md border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 id="edit-ai-cat-title" className="font-title text-title-lg text-light-on-surface">
                แก้ไขหมวดหมู่บัญชี
              </h2>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={handleSaveCategoryEdit} className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-label text-label-md text-light-on-surface">หมวดหมู่</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md"
                >
                  <option value="ต้นทุนสินค้าและวัตถุดิบ">ต้นทุนสินค้าและวัตถุดิบ</option>
                  <option value="ค่าโฆษณาและสาธารณูปโภค">ค่าโฆษณาและสาธารณูปโภค</option>
                  <option value="ค่าอาหารและใช้จ่ายส่วนตัว">ค่าอาหารและใช้จ่ายส่วนตัว</option>
                  <option value="รายได้ค่าขายหน้าร้าน">รายได้ค่าขายหน้าร้าน</option>
                  <option value="รายได้ค่าบริการ / ฟรีแลนซ์">รายได้ค่าบริการ / ฟรีแลนซ์</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md text-light-on-surface">สมุดบัญชี</label>
                  <select
                    value={editScope}
                    onChange={(e) => setEditScope(e.target.value as 'shop' | 'personal')}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md"
                  >
                    <option value="shop">บัญชีร้านค้า</option>
                    <option value="personal">บัญชีส่วนตัว</option>
                  </select>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label className="font-label text-label-md text-light-on-surface">บัญชี</label>
                  <select
                    value={editAccountId}
                    onChange={(e) => setEditAccountId(e.target.value)}
                    className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ••{acc.digits}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-md"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
