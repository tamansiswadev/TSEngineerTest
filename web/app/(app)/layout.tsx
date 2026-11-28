import Link from 'next/link';
import { apiGet } from '@/lib/api';
import { NAV, ROLE_LABEL } from '@/lib/format';
import type { User } from '@/lib/types';
import { ReportToIT } from '@/sdk/report-to-it';
import { LogoutButton } from './logout-button';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await apiGet<{ user: User }>('/auth/me');
  return (
    <div className="shell">
      <nav className="nav">
        <div className="brand">SIMRS</div>
        {NAV.filter((n) => n.roles.includes(user.role)).map((n) => (
          <Link key={n.label} href={n.href}>
            {n.label}
          </Link>
        ))}
        <div className="who">
          <div>{user.name}</div>
          <div>{ROLE_LABEL[user.role]}</div>
          <LogoutButton />
        </div>
      </nav>
      <main className="main">{children}</main>
      <ReportToIT apiBase="/api/v1" myReportsHref="/reports" />
    </div>
  );
}
