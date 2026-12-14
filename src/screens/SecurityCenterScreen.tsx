import React, { useEffect, useState } from 'react';
import { SecurityConfig } from '../types';
import {
  checkPlatformBiometricSupport,
  evaluatePasswordStrength,
  hashSecretPBKDF2,
} from '../utils/security';

interface SecurityCenterScreenProps {
  security: SecurityConfig;
  onOpenPinSetup: () => void;
  onDisablePin: () => void;
  onLockNow: () => void;
  onUpdateSecurity: (
    updates: Partial<SecurityConfig>,
    logAction?: { action: string; detail: string; severity?: 'info' | 'success' | 'warning' }
  ) => void;
  onResetLocalData: () => void;
  onShowToast: (msg: string) => void;
}

export const SecurityCenterScreen: React.FC<SecurityCenterScreenProps> = ({
  security,
  onOpenPinSetup,
  onDisablePin,
  onLockNow,
  onUpdateSecurity,
  onResetLocalData,
  onShowToast,
}) => {
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isWipeConfirmOpen, setIsWipeConfirmOpen] = useState(false);

  useEffect(() => {
    void checkPlatformBiometricSupport().then(setBiometricSupported);
  }, []);

  const strength = evaluatePasswordStrength(newPassword);

  const activeSafeguardsCount = [
    security.pinEnabled,
    Boolean(security.passwordHash),
    security.privacyMode,
    security.autoLockMinutes > 0,
    security.requirePinForSensitiveActions,
  ].filter(Boolean).length;

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError('รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษรค่ะ');
      return;
    }
    if (strength.score < 2) {
      setPasswordError('กรุณาผสมตัวอักษรและตัวเลขเพื่อความปลอดภัยยิ่งขึ้นค่ะ');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('รหัสผ่านยืนยันไม่ตรงกันค่ะ');
      return;
    }

    const { saltHex, hashHex } = await hashSecretPBKDF2(newPassword);
    onUpdateSecurity(
      { passwordHash: hashHex, passwordSalt: saltHex },
      {
        action: 'ตั้งรหัสผ่านบัญชีใหม่',
        detail: 'เข้ารหัสรหัสผ่านด้วยมาตรฐาน PBKDF2-SHA256 สำเร็จ',
        severity: 'success',
      }
    );
    setNewPassword('');
    setConfirmPassword('');
    setIsPasswordModalOpen(false);
    onShowToast('บันทึกรหัสผ่านใหม่แบบเข้ารหัสเรียบร้อยค่ะ!');
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
        {/* Left Column: Security Overview + PIN & Lock Controls */}
        <div className="flex flex-col gap-gutter-md">
          {/* Security Posture Hero Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-12 h-12 rounded-full bg-light-primary-container/30 text-light-primary flex items-center justify-center shrink-0">
                  <span
                    className="material-symbols-outlined material-symbols-filled text-headline-sm"
                    aria-hidden="true"
                  >
                    verified_user
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    ระดับการปกป้องบัญชี
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    เปิดใช้งานแล้ว {activeSafeguardsCount} จาก 5 มาตรการหลัก
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full shrink-0 ${
                  security.pinEnabled
                    ? 'bg-light-primary-container/25 text-light-on-primary-container'
                    : 'bg-accent/25 text-light-tertiary'
                }`}
              >
                <span className="font-label text-label-sm whitespace-nowrap">
                  {security.pinEnabled ? 'ปกป้องเข้มงวด' : 'แนะนำตั้ง PIN'}
                </span>
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-light-primary transition-all duration-150"
                style={{ width: `${Math.max(20, (activeSafeguardsCount / 5) * 100)}%` }}
              />
            </div>

            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex items-start gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-primary shrink-0"
                aria-hidden="true"
              >
                shield_lock
              </span>
              <p className="font-body text-body-sm text-light-on-surface text-pretty">
                รหัส PIN และรหัสผ่านของคุณถูกแปลงเป็นค่าแฮช PBKDF2-SHA256 แบบสุ่ม Salt
                ไม่มีการจัดเก็บรหัสจริงในเครื่อง พร้อมระบบป้องกันสูตรอันตรายในไฟล์ CSV อัตโนมัติค่ะ
              </p>
            </div>

            {security.pinEnabled && (
              <button
                type="button"
                onClick={onLockNow}
                className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-full shadow-sm hover:bg-light-on-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  lock
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">ล็อคหน้าจอทันที</span>
              </button>
            )}
          </section>

          {/* PIN & Access Controls */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface">
              รหัส PIN และสิทธิ์การเข้าถึง
            </h2>

            {/* 6-Digit PIN Row */}
            <div className="bg-light-surface-container-low rounded-lg p-gutter-sm flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className="w-10 h-10 rounded-full bg-light-primary-container/25 text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    pin
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-md text-light-on-surface">รหัส PIN 6 หลัก</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {security.pinEnabled
                      ? 'เปิดใช้งานแล้ว • ล็อคชั่วคราวเมื่อผิดครบ 5 ครั้ง'
                      : 'ยังไม่ได้ตั้งค่ารหัส PIN สำหรับล็อคสมุดบัญชี'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={onOpenPinSetup}
                  className="px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-on-primary-container whitespace-nowrap"
                >
                  {security.pinEnabled ? 'เปลี่ยน PIN' : 'ตั้งรหัส PIN'}
                </button>
                {security.pinEnabled && (
                  <button
                    type="button"
                    onClick={onDisablePin}
                    className="px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md hover:opacity-90 whitespace-nowrap"
                  >
                    ปิด
                  </button>
                )}
              </div>
            </div>

            {/* Require PIN for Sensitive Actions */}
            <label className="flex items-center justify-between gap-gutter-sm py-gutter-xs cursor-pointer">
              <div>
                <p className="font-body text-body-md text-light-on-surface">
                  ยืนยัน PIN ก่อนลบรายการหรือส่งออกรายงาน
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  ช่วยป้องกันการลบข้อมูลบัญชีหรือดาวน์โหลดไฟล์โดยไม่ได้ตั้งใจ
                </p>
              </div>
              <input
                type="checkbox"
                checked={security.requirePinForSensitiveActions}
                onChange={(e) =>
                  onUpdateSecurity(
                    { requirePinForSensitiveActions: e.target.checked },
                    {
                      action: e.target.checked
                        ? 'เปิดการยืนยัน PIN สำหรับรายการสำคัญ'
                        : 'ปิดการยืนยัน PIN สำหรับรายการสำคัญ',
                      detail: 'ปรับเงื่อนไขการลบรายการและการส่งออกรายงาน',
                      severity: 'info',
                    }
                  )
                }
                className="w-5 h-5 rounded text-light-primary focus:ring-light-primary border-light-outline-variant"
              />
            </label>

            {/* Privacy Mask Mode */}
            <label className="flex items-center justify-between gap-gutter-sm py-gutter-xs cursor-pointer">
              <div>
                <p className="font-body text-body-md text-light-on-surface">
                  โหมดซ่อนยอดเงิน (Privacy Mode)
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  ปิดบังยอดเงินคงเหลือและกำไรบนหน้าจอเวลาเปิดใช้งานในที่สาธารณะ
                </p>
              </div>
              <input
                type="checkbox"
                checked={security.privacyMode}
                onChange={(e) =>
                  onUpdateSecurity(
                    { privacyMode: e.target.checked },
                    {
                      action: e.target.checked ? 'เปิดโหมดซ่อนยอดเงิน' : 'ปิดโหมดซ่อนยอดเงิน',
                      detail: 'สลับการแสดงผลตัวเลขทางการเงินบนหน้าจอ',
                      severity: 'info',
                    }
                  )
                }
                className="w-5 h-5 rounded text-light-primary focus:ring-light-primary border-light-outline-variant"
              />
            </label>

            {/* Biometric Unlock */}
            <label className="flex items-center justify-between gap-gutter-sm py-gutter-xs cursor-pointer">
              <div>
                <p className="font-body text-body-md text-light-on-surface">
                  ปลดล็อคด้วย Face ID / ลายนิ้วมือ
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {biometricSupported
                    ? 'อุปกรณ์นี้รองรับการยืนยันตัวตนด้วยไบโอเมตริกซ์'
                    : 'พร้อมใช้งานร่วมกับรหัส PIN เมื่ออุปกรณ์รองรับ'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={security.biometricEnabled}
                onChange={(e) =>
                  onUpdateSecurity(
                    { biometricEnabled: e.target.checked },
                    {
                      action: e.target.checked
                        ? 'เปิดใช้การปลดล็อคด้วยไบโอเมตริกซ์'
                        : 'ปิดใช้การปลดล็อคด้วยไบโอเมตริกซ์',
                      detail: 'ตั้งค่าการเข้าใช้งานด่วนบนอุปกรณ์นี้',
                      severity: 'info',
                    }
                  )
                }
                className="w-5 h-5 rounded text-light-primary focus:ring-light-primary border-light-outline-variant"
              />
            </label>

            {/* Auto-lock Timer */}
            <div className="pt-gutter-xs border-t border-light-outline-variant/40 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                ล็อคหน้าจออัตโนมัติเมื่อไม่ได้ใช้งาน
              </span>
              <div className="grid grid-cols-4 gap-gutter-xs">
                {(
                  [
                    { val: 0, label: 'ปิด' },
                    { val: 1, label: '1 นาที' },
                    { val: 5, label: '5 นาที' },
                    { val: 15, label: '15 นาที' },
                  ] as const
                ).map((opt) => {
                  const active = security.autoLockMinutes === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() =>
                        onUpdateSecurity(
                          { autoLockMinutes: opt.val },
                          {
                            action: 'ตั้งเวลาล็อคหน้าจออัตโนมัติ',
                            detail:
                              opt.val === 0
                                ? 'ปิดการล็อคหน้าจออัตโนมัติ'
                                : `ล็อคอัตโนมัติเมื่อไม่ใช้งาน ${opt.val} นาที`,
                            severity: 'info',
                          }
                        )
                      }
                      className={`py-gutter-xs px-gutter-sm rounded-full font-label text-label-md transition-colors ${
                        active
                          ? 'bg-light-primary text-light-on-primary shadow-sm'
                          : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Account Password, Audit Log, Data Wipe */}
        <div className="flex flex-col gap-gutter-md">
          {/* Password Management Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded-full bg-light-secondary-container/25 text-light-secondary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    key
                  </span>
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    รหัสผ่านเข้าสู่ระบบ
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {security.passwordHash
                      ? 'ตั้งรหัสผ่านแบบเข้ารหัสส่วนตัวเรียบร้อยแล้ว'
                      : 'ยังไม่ได้กำหนดรหัสผ่านส่วนตัว (ใช้เข้าใช้งานด่วน)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(true)}
                className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container whitespace-nowrap shrink-0"
              >
                {security.passwordHash ? 'เปลี่ยนรหัส' : 'ตั้งรหัสผ่าน'}
              </button>
            </div>
          </section>

          {/* Security Activity Log */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">
                ประวัติความปลอดภัยล่าสุด
              </h2>
              <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                {security.securityEvents.length} รายการ
              </span>
            </div>

            <div className="divide-y divide-light-outline-variant/40 max-h-72 overflow-y-auto">
              {security.securityEvents.slice(0, 8).map((ev) => (
                <div
                  key={ev.id}
                  className="py-gutter-sm flex items-start justify-between gap-gutter-sm"
                >
                  <div className="flex items-start gap-gutter-sm min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                        ev.severity === 'warning'
                          ? 'bg-light-error-container text-light-on-error-container'
                          : ev.severity === 'success'
                          ? 'bg-light-primary-container/25 text-light-primary'
                          : 'bg-light-surface-container text-light-secondary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        {ev.severity === 'warning'
                          ? 'gpp_maybe'
                          : ev.severity === 'success'
                          ? 'verified_user'
                          : 'history'}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface">{ev.action}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                        {ev.detail}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums shrink-0">
                    {ev.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Local Data Wipe Card */}
          <section className="bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-sm border border-light-outline-variant/50 flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface">
              จัดการข้อมูลบนอุปกรณ์นี้
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              หากใช้งานบนเครื่องสาธารณะหรือต้องการเริ่มต้นใหม่
              สามารถล้างข้อมูลสมุดบัญชีและการตั้งค่าทั้งหมดออกจากเบราว์เซอร์นี้ได้ทันที
            </p>
            <button
              type="button"
              onClick={() => setIsWipeConfirmOpen(true)}
              className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-error-container text-light-on-error-container px-gutter-lg py-gutter-sm rounded-full hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                delete_forever
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">
                ล้างข้อมูลบัญชีในเครื่องนี้
              </span>
            </button>
          </section>
        </div>
      </div>

      {/* Change Password Modal */}
      {isPasswordModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwd-modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-md border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 id="pwd-modal-title" className="font-title text-title-lg text-light-on-surface">
                ตั้งรหัสผ่านบัญชีใหม่
              </h2>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleSavePassword} className="flex flex-col gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="new-pwd" className="font-label text-label-md text-light-on-surface">
                  รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)
                </label>
                <input
                  id="new-pwd"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านใหม่"
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                />
                {/* Live Strength Meter */}
                <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      ความแข็งแรงรหัสผ่าน
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface">
                      {strength.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 h-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`rounded-full ${
                          strength.score >= step
                            ? strength.colorClass
                            : 'bg-light-surface-container-high'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="confirm-pwd"
                  className="font-label text-label-md text-light-on-surface"
                >
                  ยืนยันรหัสผ่านใหม่
                </label>
                <input
                  id="confirm-pwd"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านอีกครั้ง"
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>

              {passwordError && (
                <p className="bg-light-error-container text-light-on-error-container rounded-lg p-gutter-sm font-label text-label-md">
                  {passwordError}
                </p>
              )}

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-on-primary-container font-label text-label-lg"
                >
                  บันทึกรหัสผ่าน
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Wipe Data Confirmation Modal */}
      {isWipeConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wipe-modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-sm bg-light-surface-container-lowest rounded-xl p-gutter-md shadow-md border border-light-outline-variant/50 flex flex-col gap-gutter-md">
            <h2 id="wipe-modal-title" className="font-title text-title-lg text-light-error">
              ยืนยันการล้างข้อมูลในเครื่อง
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              รายการที่บันทึกใหม่ รหัส PIN และการตั้งค่าในเบราว์เซอร์นี้จะถูกล้างกลับเป็นค่าเริ่มต้น
              ต้องการดำเนินการต่อหรือไม่คะ?
            </p>
            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setIsWipeConfirmOpen(false)}
                className="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsWipeConfirmOpen(false);
                  onResetLocalData();
                }}
                className="px-gutter-lg py-gutter-sm rounded-full bg-light-error text-light-on-error shadow-sm hover:opacity-90 font-label text-label-lg"
              >
                ยืนยันล้างข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
