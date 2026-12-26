import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, Building2, CalendarCheck, FileUp, LogOut, Menu, MessageSquareWarning, Stethoscope, Users, X } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useDirectory } from '../../lib/directory';
import { cn } from '../../lib/cn';
import { BrandLogo } from './BrandLogo';
import { QuickFind } from './QuickFind';

const NAV = [
  { to: '/', label: 'Today', icon: CalendarCheck, end: true },
  { to: '/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/establishments', label: 'Establishments', icon: Building2 },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: MessageSquareWarning, badge: true, adminOnly: true },
  { to: '/import', label: 'Bulk import', icon: FileUp, adminOnly: true },
  { to: '/team', label: 'Team & activity', icon: Users, adminOnly: true }
];

const sidebarFocus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70';

const Sidebar = ({ onNavigate }: { onNavigate?: () => void }) => {
  const { user, signOut, isAdmin } = useAuth();
  const { directory } = useDirectory();
  const pending = (directory?.pendingReports ?? 0) + (directory?.pendingClaims ?? 0);

  return (
    <div className="flex flex-col h-full bg-primary-dark text-white/90">
      <div className="flex items-center gap-2.5 px-5 h-16 shrink-0">
        <BrandLogo size={32} />
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">DocTimings</p>
          <p className="text-[11px] text-white/65">Admin</p>
        </div>
      </div>
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {NAV.filter(item => isAdmin || !item.adminOnly).map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 h-10 text-sm font-medium transition-colors',
                sidebarFocus,
                isActive ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
              )
            }
          >
            <item.icon className="w-[18px] h-[18px]" aria-hidden />
            <span className="flex-1">{item.label}</span>
            {item.badge && pending > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-warning-soft text-warning-ink text-xs font-bold grid place-items-center" aria-label={`${pending} pending`}>
                {pending}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-white/10 shrink-0">
        <div className="px-3 py-2">
          <p className="text-sm font-medium text-white truncate">{user?.name}</p>
          <p className="text-xs text-white/65 truncate">{user?.role}</p>
        </div>
        <button
          type="button"
          onClick={signOut}
          className={cn('w-full flex items-center gap-3 rounded-lg px-3 h-9 text-sm text-white/80 hover:bg-white/10 hover:text-white', sidebarFocus)}
        >
          <LogOut className="w-4 h-4" aria-hidden />
          Sign out
        </button>
      </div>
    </div>
  );
};

const Drawer = ({ onClose }: { onClose: () => void }) => {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
      if (event.key !== 'Tab' || !panel.current) return;
      const focusable = [...panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLElement>('button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, []);

  return (
    <div className="lg:hidden fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-y-0 left-0 w-64 max-w-[85vw] shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className={cn('absolute right-3 top-4 z-10 rounded-md p-1 text-white/80 hover:text-white', sidebarFocus)}
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
        <Sidebar onNavigate={onClose} />
      </div>
    </div>
  );
};

export const AppShell = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary focus:shadow-lg"
      >
        Skip to content
      </a>
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-60">
        <Sidebar />
      </aside>
      {menuOpen && <Drawer onClose={() => setMenuOpen(false)} />}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur border-b border-border">
          <div className="flex items-center gap-3 h-16 px-4 sm:px-6 lg:px-8 max-w-6xl">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-muted hover:bg-soft"
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu className="w-5 h-5" />
            </button>
            <QuickFind />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-6xl focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
