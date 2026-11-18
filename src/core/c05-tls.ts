export type CertFlags = { expired: boolean; wrongDomain: boolean; untrustedCa: boolean; brokenChain: boolean }

export type CertCheck = { id: keyof CertFlags | 'ok'; label: string; pass: boolean }

export const validateCert = (f: CertFlags): { checks: CertCheck[]; safe: boolean } => {
  const checks: CertCheck[] = [
    { id: 'expired', label: 'تاریخ اعتبار گواهی', pass: !f.expired },
    { id: 'wrongDomain', label: 'تطابق نام دامنه با گواهی', pass: !f.wrongDomain },
    { id: 'brokenChain', label: 'زنجیرهٔ امضا تا ریشه', pass: !f.brokenChain },
    { id: 'untrustedCa', label: 'ریشه در فروشگاه اعتماد', pass: !f.untrustedCa }
  ]
  return { checks, safe: checks.every((c) => c.pass) }
}
