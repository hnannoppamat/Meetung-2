export interface PasswordStrengthResult {
  score: number; // 0 to 4
  label: string;
  colorClass: string;
  checks: {
    minLength: boolean;
    hasLetter: boolean;
    hasNumber: boolean;
    hasSpecialOrUpper: boolean;
  };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Constant-time string comparison to reduce timing side-channel leakage.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Derive a salted PBKDF2-SHA256 hash using the browser's Web Crypto API.
 * Never persists raw PINs or passwords.
 */
export async function hashSecretPBKDF2(
  secret: string,
  existingSaltHex?: string
): Promise<{ saltHex: string; hashHex: string }> {
  const saltBytes = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : window.crypto.getRandomValues(new Uint8Array(16));
  const saltHex = bytesToHex(saltBytes);

  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return {
    saltHex,
    hashHex: bytesToHex(new Uint8Array(derivedBits)),
  };
}

export async function verifySecretPBKDF2(
  secret: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  if (!saltHex || !expectedHashHex) return false;
  const { hashHex } = await hashSecretPBKDF2(secret, saltHex);
  return constantTimeEqual(hashHex, expectedHashHex);
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasLetter: /[a-zA-Zก-ฮ]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecialOrUpper: /[A-Z!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
  };

  const score = Object.values(checks).filter(Boolean).length;

  if (!password) {
    return { score: 0, label: 'ยังไม่ระบุ', colorClass: 'bg-light-outline-variant', checks };
  }
  if (score <= 1) {
    return { score, label: 'คาดเดาง่าย', colorClass: 'bg-light-error', checks };
  }
  if (score === 2) {
    return { score, label: 'ปานกลาง', colorClass: 'bg-accent', checks };
  }
  if (score === 3) {
    return { score, label: 'ปลอดภัยดี', colorClass: 'bg-light-secondary', checks };
  }
  return { score, label: 'ปลอดภัยสูงมาก', colorClass: 'bg-light-primary', checks };
}

/**
 * Prevent CSV Formula Injection (DDE / Excel formula execution) when exporting accounting reports.
 */
export function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(escaped);
  return `"${needsFormulaGuard ? `'${escaped}` : escaped}"`;
}

const ALLOWED_RECEIPT_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateReceiptFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_RECEIPT_MIMES.has(file.type)) {
    return {
      valid: false,
      error: 'รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WebP เท่านั้นค่ะ',
    };
  }
  if (file.size > MAX_RECEIPT_SIZE_BYTES) {
    return {
      valid: false,
      error: 'ขนาดไฟล์เกิน 5 MB กรุณาเลือกรูปภาพที่มีขนาดเล็กลงค่ะ',
    };
  }
  return { valid: true };
}

export function isValidThaiTaxId(taxId: string): boolean {
  return /^\d{13}$/.test(taxId.trim());
}

export function maskMoneyDisplay(formatted: string, privacyMode: boolean): string {
  if (!privacyMode) return formatted;
  const prefix = formatted.startsWith('+')
    ? '+฿'
    : formatted.startsWith('-')
    ? '-฿'
    : formatted.startsWith('$')
    ? '$'
    : '฿';
  return `${prefix}••,•••.••`;
}

export async function checkPlatformBiometricSupport(): Promise<boolean> {
  try {
    if (
      typeof window !== 'undefined' &&
      window.PublicKeyCredential &&
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
    ) {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return false;
  } catch {
    return false;
  }
}

export function formatThaiTimestamp(date = new Date()): string {
  return date.toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
