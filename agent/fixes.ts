/**
 * The fixes the fake agent knows. A real agent would read the code and write the change;
 * this one recognises the bugs planted in the mock SIMRS and applies a prepared edit.
 */

export interface ReportForFix {
  description: string;
  pageUrl: string;
  consoleErrors: string[];
}

export interface KnownFix {
  id: string;
  /** Pull request title and the first line of the commit. */
  title: string;
  matches(r: ReportForFix): boolean;
  file: string;
  find: string;
  replace: string;
  /** What changed and why, for the pull request and for IT in SIMRS. */
  summary: string;
}

const text = (r: ReportForFix) => `${r.description} ${r.consoleErrors.join(' ')}`.toLowerCase();
const onPage = (r: ReportForFix, path: string) => {
  try {
    return new URL(r.pageUrl).pathname.startsWith(path);
  } catch {
    return false;
  }
};

export const KNOWN_FIXES: KnownFix[] = [
  {
    id: 'pharmacy-stock-url',
    title: 'Pharmacy: load stock levels from /pharmacy/stock-levels',
    matches: (r) => onPage(r, '/pharmacy') && text(r).includes('stock'),
    file: 'web/app/(app)/pharmacy/stock-banner.tsx',
    find: "fetch('/api/v1/stock-levels')",
    replace: "fetch('/api/v1/pharmacy/stock-levels')",
    summary:
      'The stock banner called /api/v1/stock-levels, which does not exist, so it always showed "Stock levels are unavailable" and logged a 404. The API serves stock at /api/v1/pharmacy/stock-levels (docs/API.md). The banner now calls that path and shows drugs below their reorder level.',
  },
  {
    id: 'dashboard-queue-count',
    title: 'Dashboard: count only patients still waiting or called',
    matches: (r) => (onPage(r, '/dashboard') || text(r).includes('dashboard')) && /queue|waiting/.test(text(r)),
    file: 'api/src/hospital/hospital.controller.ts',
    find: '      this.prisma.queueEntry.count(),',
    replace: "      this.prisma.queueEntry.count({ where: { status: { not: 'DONE' } } }),",
    summary:
      '"Patients in queue" on the dashboard counted every queue entry, including patients already marked Done, so it showed more than the registration queue. GET /dashboard now counts only entries that are not DONE.',
  },
];

export function findFix(r: ReportForFix): KnownFix | undefined {
  return KNOWN_FIXES.find((f) => f.matches(r));
}
