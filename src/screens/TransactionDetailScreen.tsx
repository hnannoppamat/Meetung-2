import React, { useEffect, useState } from 'react';
import { AccountScope, BankAccount, Transaction } from '../types';
import { RECEIPT_FALLBACK_URL, RECEIPT_HOTLINK_URL } from '../data/initialData';
import { formatTHB } from '../utils/thaiParser';
import { ResilientImage } from '../components/ResilientImage';

interface TransactionDetailScreenProps {
  transaction: Transaction;
  accounts: BankAccount[];
  onSaveChanges: (txId: string, updates: Partial<Transaction>) => void;
  onDeleteTransaction: (txId: string) => void;
}

export const TransactionDetailScreen: React.FC<TransactionDetailScreenProps> = ({
  transaction,
  accounts,
  onSaveChanges,
  onDeleteTransaction,
}) => {
  const [category, setCategory] = useState(transaction.category);
  const [scope, setScope] = useState<AccountScope>(transaction.scope);
  const [accountLabel, setAccountLabel] = useState(transaction.accountLabel);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    setCategory(transaction.category);
    setScope(transaction.scope);
    setAccountLabel(transaction.accountLabel);
    setFeedback(null);
  }, [transaction]);

  const vatAmount =
    transaction.vatAmount ?? Math.round(((transaction.amountTHB * 7) / 107) * 100) / 100;
  const preVat = Math.round((transaction.amountTHB - vatAmount) * 100) / 100;

  const handleSave = () => {
    const matchedAcc = accounts.find((a) => `${a.name} ••${a.digits}` === accountLabel);
    onSaveChanges(transaction.id, {
      category,
      scope,
      accountLabel,
      accountId: matchedAcc?.id ?? transaction.accountId,
    });
    setFeedback({ type: 'success', msg: 'บันทึกการแก้ไขรายการเรียบร้อยแล้วค่ะ' });
  };

  const handleDelete = () => {
    onDeleteTransaction(transaction.id);
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
        <div className="flex flex-col gap-gutter-md">
          {/* Transaction Summary Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-12 h-12 rounded-full bg-light-primary-container/25 text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {transaction.icon}
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    {transaction.title}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                    {transaction.dateLabel} •{' '}
                    {transaction.source === 'scan'
                      ? 'สแกนบิล AI'
                      : transaction.source === 'voice'
                      ? 'พูดบันทึก AI'
                      : 'รับโอน QR'}
                  </p>
                </div>
              </div>
              <span
                className={`font-mono text-title-lg tabular-nums shrink-0 ${
                  transaction.type === 'income' ? 'text-light-tertiary' : 'text-light-error'
                }`}
              >
                {transaction.type === 'income' ? '+' : '-'}
                {formatTHB(transaction.amountTHB)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  ยอดก่อน VAT
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {formatTHB(preVat)}
                </span>
              </div>
              <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  ภาษีซื้อ (VAT 7%)
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {formatTHB(vatAmount)}
                </span>
              </div>
            </div>
          </section>

          {/* Editable Accounting Fields */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface">แก้ไขการจัดหมวดหมู่</h3>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="detail-category"
                className="font-label text-label-md text-light-on-surface"
              >
                หมวดหมู่บัญชี
              </label>
              <select
                id="detail-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
              >
                <option value="ต้นทุนสินค้าและวัตถุดิบ">ต้นทุนสินค้าและวัตถุดิบ</option>
                <option value="ค่าบรรจุภัณฑ์และอุปกรณ์ร้าน">ค่าบรรจุภัณฑ์และอุปกรณ์ร้าน</option>
                <option value="ค่าโฆษณาและสาธารณูปโภค">ค่าโฆษณาและสาธารณูปโภค</option>
                <option value="ค่าอาหารและใช้จ่ายส่วนตัว">ค่าอาหารและใช้จ่ายส่วนตัว</option>
                <option value="รายได้ค่าขายหน้าร้าน">รายได้ค่าขายหน้าร้าน</option>
                <option value="รายได้ค่าบริการ / ฟรีแลนซ์">รายได้ค่าบริการ / ฟรีแลนซ์</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="detail-scope"
                  className="font-label text-label-md text-light-on-surface"
                >
                  ประเภท
                </label>
                <select
                  id="detail-scope"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as AccountScope)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                >
                  <option value="shop">บัญชีร้านค้า</option>
                  <option value="personal">บัญชีส่วนตัว</option>
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="detail-account"
                  className="font-label text-label-md text-light-on-surface"
                >
                  ชำระจากบัญชี
                </label>
                <select
                  id="detail-account"
                  value={accountLabel}
                  onChange={(e) => setAccountLabel(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                >
                  <option value="กสิกรไทย ••4821">กสิกรไทย ••4821</option>
                  <option value="ไทยพาณิชย์ ••1904">ไทยพาณิชย์ ••1904</option>
                  <option value="กรุงไทย ••7732">กรุงไทย ••7732</option>
                  <option value="เงินสดหน้าร้าน">เงินสดหน้าร้าน</option>
                  <option value="บัตรเครดิต KTC ••9012">บัตรเครดิต KTC ••9012</option>
                </select>
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-lg p-gutter-sm flex items-center gap-gutter-xs ${
                  feedback.type === 'success'
                    ? 'bg-light-primary-container/25 text-light-on-primary-container'
                    : 'bg-light-error-container text-light-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-label text-label-md">{feedback.msg}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm rounded-full hover:opacity-90 transition-opacity duration-150"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  delete
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">ลบรายการ</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded-full shadow-sm hover:bg-light-on-primary-container transition-colors duration-150"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  save
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">บันทึกแก้ไข</span>
              </button>
            </div>
          </section>
        </div>

        {/* Scanned Receipt Photo & OCR Preview */}
        <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface">รูปใบเสร็จที่แนบไว้</h3>
            <span className="font-label text-label-md text-light-secondary">
              อ่าน OCR ครบ 100%
            </span>
          </div>

          <ResilientImage
            primarySrc={RECEIPT_HOTLINK_URL}
            fallbackSrc={RECEIPT_FALLBACK_URL}
            alt={`ภาพใบเสร็จรับเงิน ${transaction.title}`}
            className="w-full h-48 lg:h-64 object-cover rounded-lg border border-light-outline-variant/50"
          />

          <div className="bg-accent/15 border border-accent/40 rounded-lg p-gutter-sm flex items-start gap-gutter-sm">
            <span
              className="material-symbols-outlined text-title-md text-light-tertiary shrink-0"
              aria-hidden="true"
            >
              auto_awesome
            </span>
            <p className="font-body text-body-sm text-light-on-surface text-pretty">
              {transaction.aiNote ||
                'เลขที่ใบกำกับภาษี INV-2026-8841 • ออกโดย บริษัท โรสเตอร์ สเปเชียลตี้ จำกัด สามารถใช้เคลมภาษีซื้อเดือน ธ.ค. ได้ค่ะ'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
