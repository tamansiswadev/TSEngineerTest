const TZ = 'Asia/Jakarta';

/** "14:05" in WIB. */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}

/** Age in whole years on `today`. */
export function ageOn(birthIso: string, today: Date = new Date()): number {
  const b = new Date(birthIso);
  let age = today.getUTCFullYear() - b.getUTCFullYear();
  const m = today.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < b.getUTCDate())) age--;
  return age;
}

export const ROLE_LABEL = {
  DOCTOR: 'Doctor',
  NURSE: 'Nurse',
  REGISTRATION: 'Registration',
  PHARMACY: 'Pharmacy',
  IT: 'IT',
} as const;

/** Which pages each role sees in the sidebar. */
export const NAV: { href: string; label: string; roles: readonly string[] }[] = [
  { href: '/dashboard', label: 'Dashboard', roles: ['DOCTOR', 'NURSE', 'REGISTRATION', 'PHARMACY', 'IT'] },
  { href: '/queue', label: 'Registration queue', roles: ['DOCTOR', 'NURSE', 'REGISTRATION', 'IT'] },
  { href: '/ward', label: 'Ward board', roles: ['DOCTOR', 'NURSE', 'IT'] },
  { href: '/pharmacy', label: 'Pharmacy orders', roles: ['DOCTOR', 'PHARMACY', 'IT'] },
  { href: '/reports', label: 'My reports', roles: ['DOCTOR', 'NURSE', 'REGISTRATION', 'PHARMACY'] },
  { href: '/reports', label: 'IT reports', roles: ['IT'] },
  { href: '/it/tokens', label: 'Agent tokens', roles: ['IT'] },
  { href: '/it/audit', label: 'Audit log', roles: ['IT'] },
];

/** "27 Nov, 14:05" in WIB. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}
