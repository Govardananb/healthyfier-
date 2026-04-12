'use client';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';

interface TopBarProps {
  transparent?: boolean;
}

export default function TopBar({ transparent = false }: TopBarProps) {
  const { user } = useAuth();

  return (
    <header
      className={`fixed top-0 w-full z-50 ${
        transparent
          ? 'bg-transparent'
          : 'bg-white/80 backdrop-blur-md shadow-sm'
      }`}
    >
      <div className="flex items-center justify-between px-6 h-16 w-full max-w-screen-xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center">
            <span
              className="material-symbols-outlined text-white text-base"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              eco
            </span>
          </div>
          <span className="text-xl font-extrabold text-primary tracking-tight">
            Healthyfier
          </span>
        </div>
        <Link href="/profile">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-surface-container-high border-2 border-primary/20 flex items-center justify-center">
            {user?.photoURL ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.photoURL}
                alt={user.displayName || 'Profile'}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="material-symbols-outlined text-on-surface-variant text-lg">
                person
              </span>
            )}
          </div>
        </Link>
      </div>
    </header>
  );
}
