'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconBell, IconBook, IconRoute, IconSpark } from './Icons';

export default function TabBar({ alertCount = 0 }: { alertCount?: number }) {
  const path = usePathname() || '';
  const on = (p: string) => (path === p || path.startsWith(`${p}/`) || (p === '/today' && path.startsWith('/jobs')) ? 'on' : '');
  return (
    <nav className="tabbar" aria-label="Main">
      <Link href="/today" className={on('/today')}><IconRoute />Today</Link>
      <Link href="/alerts" className={on('/alerts')}>
        <IconBell />Alerts
        {alertCount > 0 && <span className="count">{alertCount}</span>}
      </Link>
      <Link href="/library" className={on('/library')}><IconBook />Library</Link>
      <Link href="/flo" className={on('/flo')}><IconSpark />Ask FLO</Link>
    </nav>
  );
}
