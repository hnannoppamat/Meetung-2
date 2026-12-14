import { AccountScope, CurrencyCode, CurrencyRate } from '../types';

export interface ParsedVoiceEntry {
  transcript: string;
  title: string;
  category: string;
  amountTHB: number;
  isIncome: boolean;
  fxNote: string;
  originalCurrency?: CurrencyCode;
  originalAmount?: number;
  tip: string;
  scope: AccountScope;
  scopeLabel: string;
  bankLabel: string;
  accountId: string;
  icon: string;
}

export const VOICE_PRESETS: Record<'coffee' | 'lunch' | 'income' | 'usd', ParsedVoiceEntry> = {
  coffee: {
    transcript: '“ซื้อเมล็ดกาแฟคั่วกลางเข้าร้าน 850 บาท จ่ายผ่านบัญชีกสิกร”',
    title: 'ค่าวัตถุดิบ / ต้นทุนขาย (COGS)',
    category: 'ต้นทุนสินค้าและวัตถุดิบ',
    amountTHB: 850,
    isIncome: false,
    fxNote: '',
    tip: 'รายการนี้เป็นต้นทุนสินค้าของร้านค้า สามารถนำไปหักค่าใช้จ่ายทางภาษีได้ค่ะ',
    scope: 'shop',
    scopeLabel: 'บัญชีร้านค้า',
    bankLabel: 'กสิกรไทย ••4821',
    accountId: 'acc-kbank',
    icon: 'local_cafe',
  },
  lunch: {
    transcript: '“กินข้าวกลางวันกับเพื่อน 180 บาท จ่ายเงินสด”',
    title: 'ค่าอาหารและเครื่องดื่ม',
    category: 'ค่าอาหารและใช้จ่ายส่วนตัว',
    amountTHB: 180,
    isIncome: false,
    fxNote: '',
    tip: 'เป็นรายจ่ายส่วนตัว แยกออกจากบัญชีร้านค้าให้เรียบร้อยแล้วค่ะ',
    scope: 'personal',
    scopeLabel: 'บัญชีส่วนตัว',
    bankLabel: 'กระเป๋าเงินสด',
    accountId: 'acc-scb',
    icon: 'restaurant',
  },
  income: {
    transcript: '“ลูกค้าโอนค่าออกแบบโลโก้ 4,500 บาท เข้าบัญชีไทยพาณิชย์”',
    title: 'รายได้ค่าบริการ / ฟรีแลนซ์',
    category: 'รายได้ค่าบริการ / ฟรีแลนซ์',
    amountTHB: 4500,
    isIncome: true,
    fxNote: '',
    tip: 'บันทึกเป็นรายรับของร้านค้าเรียบร้อย! อย่าลืมกันเงิน 5% ไว้สำหรับภาษีนะคะ',
    scope: 'shop',
    scopeLabel: 'บัญชีร้านค้า',
    bankLabel: 'ไทยพาณิชย์ ••1904',
    accountId: 'acc-scb',
    icon: 'payments',
  },
  usd: {
    transcript: '“จ่ายค่าโฆษณา Facebook 25 ดอลลาร์ ผ่านบัตรเครดิต”',
    title: 'ค่าโฆษณาและการตลาดออนไลน์',
    category: 'ค่าโฆษณาและสาธารณูปโภค',
    amountTHB: 862.5,
    isIncome: false,
    fxNote: '$25.00 USD (เรท 34.50)',
    originalCurrency: 'USD',
    originalAmount: 25,
    tip: 'แปลงสกุลเงิน USD เป็นบาทให้อัตโนมัติ และจัดเข้าหมวดค่าการตลาดร้านค้าค่ะ',
    scope: 'shop',
    scopeLabel: 'บัญชีร้านค้า',
    bankLabel: 'บัตรเครดิต KTC ••9012',
    accountId: 'acc-kbank',
    icon: 'campaign',
  },
};

export function parseThaiVoiceInput(rawText: string, fxRates: CurrencyRate[]): ParsedVoiceEntry {
  const clean = rawText.trim();
  const lower = clean.toLowerCase();

  // Extract numeric amount
  const numMatch = clean.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  const rawNum = numMatch ? parseFloat(numMatch[1]) : 350;

  // Detect currency
  const usdRate = fxRates.find((r) => r.code === 'USD')?.rateToTHB ?? 34.5;
  const jpyRate = fxRates.find((r) => r.code === 'JPY')?.rateToTHB ?? 0.231;
  const eurRate = fxRates.find((r) => r.code === 'EUR')?.rateToTHB ?? 37.2;
  const cnyRate = fxRates.find((r) => r.code === 'CNY')?.rateToTHB ?? 4.82;

  let currency: CurrencyCode = 'THB';
  let rate = 1;
  let fxNote = '';

  if (/ดอลลาร์|usd|\$/i.test(clean)) {
    currency = 'USD';
    rate = usdRate;
    fxNote = `$${rawNum.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD (เรท ${rate.toFixed(2)})`;
  } else if (/เยน|jpy|¥/i.test(clean)) {
    currency = 'JPY';
    rate = jpyRate;
    fxNote = `¥${rawNum.toLocaleString('en-US')} JPY (เรท ${rate.toFixed(3)})`;
  } else if (/ยูโร|eur|€/i.test(clean)) {
    currency = 'EUR';
    rate = eurRate;
    fxNote = `€${rawNum.toLocaleString('en-US', { minimumFractionDigits: 2 })} EUR (เรท ${rate.toFixed(2)})`;
  } else if (/หยวน|cny/i.test(clean)) {
    currency = 'CNY';
    rate = cnyRate;
    fxNote = `¥${rawNum.toLocaleString('en-US', { minimumFractionDigits: 2 })} CNY (เรท ${rate.toFixed(2)})`;
  }

  const amountTHB = Math.round(rawNum * rate * 100) / 100;

  // Detect income vs expense
  const isIncome = /รับเงิน|ยอดขาย|ลูกค้าโอน|ขายได้|รายได้|ค่าจ้าง|โอนเข้า/.test(lower);

  // Detect scope & category
  const isPersonal = /ส่วนตัว|ข้าวกลางวัน|กินข้าว|กาแฟแก้ว|ดูหนัง|ช้อปปิ้ง|เพื่อน|ครอบครัว/.test(lower);
  const isAds = /โฆษณา|ยิงแอด|facebook|tiktok|ค่าไฟ|ค่าน้ำ|อินเทอร์เน็ต|ค่าเช่า/.test(lower);
  const isCogs = /เมล็ดกาแฟ|นม|แก้ว|วัตถุดิบ|สินค้า|น้ำตาล|แพ็กเกจ|กล่อง|เข้าร้าน/.test(lower);

  const scope: AccountScope = isPersonal ? 'personal' : 'shop';
  const scopeLabel = scope === 'shop' ? 'บัญชีร้านค้า' : 'บัญชีส่วนตัว';

  let category = 'ค่าใช้จ่ายทั่วไป';
  let title = clean.length > 36 ? clean.slice(0, 34) + '…' : clean;
  let icon = 'receipt_long';
  let tip = 'น้องมีตังค์จัดหมวดหมู่ให้อัตโนมัติแล้ว ตรวจสอบก่อนกดยืนยันได้เลยค่ะ';

  if (isIncome) {
    category = /ออกแบบ|ฟรีแลนซ์|ค่าจ้าง|บริการ/.test(lower)
      ? 'รายได้ค่าบริการ / ฟรีแลนซ์'
      : 'รายได้ค่าขายหน้าร้าน';
    title = category;
    icon = 'payments';
    tip = 'บันทึกเป็นรายรับเรียบร้อย! แนะนำแบ่ง 5-10% สำรองภาษีและเงินออมร้านนะคะ';
  } else if (isAds) {
    category = 'ค่าโฆษณาและสาธารณูปโภค';
    title = 'ค่าโฆษณาและการตลาด / สาธารณูปโภค';
    icon = 'campaign';
    tip = 'จัดเข้าหมวดค่าโฆษณาและสาธารณูปโภคของร้านค้า สามารถใช้หักค่าใช้จ่ายได้ค่ะ';
  } else if (isCogs || scope === 'shop') {
    category = 'ต้นทุนสินค้าและวัตถุดิบ';
    title = 'ค่าวัตถุดิบ / ต้นทุนขาย (COGS)';
    icon = 'local_cafe';
    tip = 'รายการนี้เป็นต้นทุนสินค้าของร้านค้า สามารถนำไปหักค่าใช้จ่ายทางภาษีได้ค่ะ';
  } else {
    category = 'ค่าอาหารและใช้จ่ายส่วนตัว';
    title = 'ค่าอาหารและใช้จ่ายส่วนตัว';
    icon = 'restaurant';
    tip = 'เป็นรายจ่ายส่วนตัว แยกออกจากบัญชีร้านค้าให้เรียบร้อยแล้วค่ะ';
  }

  // Detect bank
  let bankLabel = scope === 'shop' ? 'กสิกรไทย ••4821' : 'ไทยพาณิชย์ ••1904';
  let accountId = scope === 'shop' ? 'acc-kbank' : 'acc-scb';
  if (/ไทยพาณิชย์|scb/i.test(clean)) {
    bankLabel = 'ไทยพาณิชย์ ••1904';
    accountId = 'acc-scb';
  } else if (/กรุงไทย|ktb/i.test(clean)) {
    bankLabel = 'กรุงไทย ••7732';
    accountId = 'acc-ktb';
  } else if (/wise/i.test(clean)) {
    bankLabel = 'Wise Business ••3109';
    accountId = 'acc-wise';
  } else if (/เงินสด/.test(clean)) {
    bankLabel = 'กระเป๋าเงินสด';
  }

  return {
    transcript: `“${clean}”`,
    title,
    category,
    amountTHB,
    isIncome,
    fxNote,
    originalCurrency: currency !== 'THB' ? currency : undefined,
    originalAmount: currency !== 'THB' ? rawNum : undefined,
    tip,
    scope,
    scopeLabel,
    bankLabel,
    accountId,
    icon,
  };
}

export function formatTHB(amount: number, showDecimals = true): string {
  return (
    '฿' +
    Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    })
  );
}
