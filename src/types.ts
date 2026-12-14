export type ScreenId =
  | 'login'
  | 'dashboard'
  | 'accounts'
  | 'record'
  | 'ledger'
  | 'detail'
  | 'export'
  | 'planner'
  | 'currency'
  | 'profile'
  | 'security';

export type AccountScope = 'shop' | 'personal';
export type ScopeFilter = 'all' | AccountScope;
export type CurrencyCode = 'THB' | 'USD' | 'JPY' | 'EUR' | 'CNY' | 'SGD';

export interface BankAccount {
  id: string;
  name: string;
  subtitle: string;
  digits: string;
  scope: AccountScope;
  currency: CurrencyCode;
  balance: number;
  icon: string;
  tintClass: string;
  isPrimaryQR?: boolean;
}

export interface Transaction {
  id: string;
  title: string;
  subtitle: string;
  dateGroup: 'today' | 'yesterday' | 'earlier';
  dateLabel: string;
  type: 'income' | 'expense';
  scope: AccountScope;
  category: string;
  accountId: string;
  accountLabel: string;
  amountTHB: number;
  originalCurrency?: CurrencyCode;
  originalAmount?: number;
  vatAmount?: number;
  hasReceipt?: boolean;
  receiptVendor?: string;
  taxInvoiceNo?: string;
  taxDeductible?: boolean;
  source: 'qr' | 'scan' | 'voice' | 'manual';
  icon: string;
  iconColorClass: string;
  aiNote?: string;
}

export interface FinancialGoal {
  id: string;
  title: string;
  monthlyAmount: number;
  monthsRemaining: number;
  dueLabel?: string;
  savedAmount: number;
  targetAmount: number;
  icon: string;
  tintClass: string;
  barClass: string;
  textClass: string;
}

export interface CurrencyRate {
  code: 'USD' | 'JPY' | 'EUR' | 'CNY';
  name: string;
  usageNote: string;
  rateToTHB: number;
  step: string;
  isPrimary?: boolean;
}

export interface ShopProfile {
  ownerName: string;
  email: string;
  planName: string;
  shopName: string;
  taxId: string;
  businessType: string;
  notifyBudget: boolean;
  notifyDailySummary: boolean;
  autoCloudBackup: boolean;
}

export interface SecurityEvent {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'success' | 'warning';
}

export interface SecurityConfig {
  pinEnabled: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  passwordHash: string | null;
  passwordSalt: string | null;
  privacyMode: boolean;
  autoLockMinutes: 0 | 1 | 5 | 15;
  requirePinForSensitiveActions: boolean;
  biometricEnabled: boolean;
  failedPinAttempts: number;
  lockoutUntil: number | null;
  securityEvents: SecurityEvent[];
}

export interface AppState {
  isAuthenticated: boolean;
  baseCurrency: 'THB' | 'USD' | 'SGD';
  fxMode: 'auto' | 'custom';
  fxRates: CurrencyRate[];
  accounts: BankAccount[];
  transactions: Transaction[];
  goals: FinancialGoal[];
  shopProfile: ShopProfile;
  security: SecurityConfig;
  selectedTransactionId: string;
}
