export interface WebAuthnResult {
  ok: boolean;
  credentialId?: string;
  reason?: 'unsupported' | 'iframe_blocked' | 'cancelled' | 'not_enrolled' | 'error';
  message: string;
}

const PASSKEY_CRED_KEY = 'meetung_passkey_cred_id_v1';

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUint8Array(base64url: string): Uint8Array {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function getStoredPasskeyId(): string | null {
  try {
    return localStorage.getItem(PASSKEY_CRED_KEY);
  } catch {
    return null;
  }
}

export function clearStoredPasskeyId(): void {
  try {
    localStorage.removeItem(PASSKEY_CRED_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isWebAuthnAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials !== 'undefined'
  );
}

/**
 * Registers a real platform biometric Passkey (Face ID / Touch ID / Windows Hello)
 * using the WebAuthn API.
 */
export async function registerBiometricPasskey(
  userEmail: string,
  userName: string
): Promise<WebAuthnResult> {
  if (!isWebAuthnAvailable()) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'เบราว์เซอร์หรืออุปกรณ์นี้ยังไม่รองรับ Face ID / Passkey ค่ะ',
    };
  }

  try {
    const challenge = window.crypto.getRandomValues(new Uint8Array(32));
    const userId = new TextEncoder().encode(userEmail || 'meetung-user');

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'มีตังค์ (MeeTung)',
          id: window.location.hostname,
        },
        user: {
          id: userId,
          name: userEmail || 'user@meetung.app',
          displayName: userName || 'ผู้ใช้งานมีตังค์',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 }, // ES256
          { type: 'public-key', alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ยกเลิกการลงทะเบียน Face ID / ลายนิ้วมือค่ะ',
      };
    }

    const credId = bufferToBase64Url(credential.rawId);
    try {
      localStorage.setItem(PASSKEY_CRED_KEY, credId);
    } catch {
      // Ignore storage quota error
    }

    return {
      ok: true,
      credentialId: credId,
      message: 'ลงทะเบียน Face ID / Passkey บนอุปกรณ์นี้สำเร็จค่ะ!',
    };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : '';
    if (name === 'SecurityError' || /publickey-credentials|feature policy|permissions policy/i.test(msg)) {
      return {
        ok: false,
        reason: 'iframe_blocked',
        message:
          'หน้าต่างพรีวิวในกรอบ (iframe) จำกัดการเรียกเซ็นเซอร์ Face ID โดยตรง — สามารถเปิดลิงก์แอปในแท็บใหม่เพื่อสแกน Face ID จริง หรือยืนยันผ่านรหัส PIN แทนได้ค่ะ',
      };
    }
    if (name === 'NotAllowedError') {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ไม่ได้รับอนุญาตหรือยกเลิกการสแกน Face ID บนอุปกรณ์ค่ะ',
      };
    }
    return {
      ok: false,
      reason: 'error',
      message: 'ไม่สามารถเชื่อมต่อเซ็นเซอร์ Face ID บนอุปกรณ์นี้ได้ค่ะ',
    };
  }
}

/**
 * Verifies the user via a registered platform Passkey (Face ID / Touch ID / Windows Hello).
 */
export async function authenticateWithBiometricPasskey(): Promise<WebAuthnResult> {
  if (!isWebAuthnAvailable()) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'เบราว์เซอร์หรืออุปกรณ์นี้ยังไม่รองรับ Face ID / Passkey ค่ะ',
    };
  }

  const storedId = getStoredPasskeyId();
  if (!storedId) {
    return {
      ok: false,
      reason: 'not_enrolled',
      message: 'ยังไม่ได้ลงทะเบียน Face ID บนเครื่องนี้ กดลงทะเบียนได้เลยค่ะ',
    };
  }

  try {
    const challenge = window.crypto.getRandomValues(new Uint8Array(32));
    const allowId = base64UrlToUint8Array(storedId);

    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          {
            type: 'public-key',
            id: allowId.buffer as ArrayBuffer,
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ยกเลิกการยืนยันตัวตนด้วย Face ID ค่ะ',
      };
    }

    return {
      ok: true,
      credentialId: storedId,
      message: 'ยืนยันตัวตนด้วย Face ID สำเร็จค่ะ!',
    };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : '';
    if (name === 'SecurityError' || /publickey-credentials|feature policy|permissions policy/i.test(msg)) {
      return {
        ok: false,
        reason: 'iframe_blocked',
        message:
          'หน้าต่างพรีวิวในกรอบ (iframe) จำกัดการเรียกเซ็นเซอร์ Face ID โดยตรง — สามารถเปิดลิงก์แอปในแท็บใหม่เพื่อสแกน Face ID จริง หรือยืนยันผ่านรหัส PIN แทนได้ค่ะ',
      };
    }
    if (name === 'NotAllowedError') {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ยกเลิกการสแกน Face ID หรือหมดเวลายืนยันตัวตนค่ะ',
      };
    }
    return {
      ok: false,
      reason: 'error',
      message: 'ไม่สามารถยืนยันตัวตนด้วย Face ID ได้ในขณะนี้ค่ะ',
    };
  }
}
