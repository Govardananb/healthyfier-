'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/home', icon: 'home_app_logo', label: 'Home' },
  { href: '/scan', icon: 'qr_code_scanner', label: 'Scan' },
  { href: '/progress', icon: 'query_stats', label: 'Progress' },
  { href: '/profile', icon: 'person', label: 'Profile' },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 w-full bg-white/80 backdrop-blur-md rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.06)] z-50">
      <div 
        className="flex justify-around items-center px-4 pt-2 max-w-screen-xl mx-auto"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.2rem)' }}
      >
        {navItems.map(({ href, icon, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center px-5 py-2 rounded-2xl transition-all duration-200 ${
                active
                  ? 'bg-emerald-50 text-primary'
                  : 'text-slate-400 hover:text-primary'
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={active ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {icon}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider mt-1">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
