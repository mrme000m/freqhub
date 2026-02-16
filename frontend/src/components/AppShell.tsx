/*
 * FreqHub - Multi-bot dashboard for Freqtrade
 * Copyright (C) 2025 - 2026  FreqHub Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { type ReactNode, useMemo } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';

import { useAuth } from '../contexts/useAuth.js';
import { useUIStore } from '../stores/uiStore.js';
import { Button } from './ui/Button.js';
import { ToastViewport } from './ui/ToastViewport.js';
import { cn } from '../utils/cn.js';

type NavItem = {
  to: string;
  label: string;
  roles?: Array<'superadmin' | 'auditor' | 'user'>;
};

const navLinkBase =
  'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground';

export function AppShell({ children, appVersion }: { children: ReactNode; appVersion: string }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useUIStore();

  const items: NavItem[] = useMemo(
    () => [
      { to: '/dashboard', label: 'Dashboard', roles: ['superadmin', 'auditor', 'user'] },
      { to: '/bots', label: 'Bots', roles: ['superadmin', 'auditor', 'user'] },
      { to: '/compare', label: 'Compare', roles: ['superadmin', 'auditor', 'user'] },
      { to: '/configs', label: 'Configs', roles: ['superadmin', 'auditor', 'user'] },
      { to: '/audit', label: 'Audit Logs', roles: ['superadmin', 'auditor'] },
      { to: '/users', label: 'Users', roles: ['superadmin'] },
      { to: '/mock', label: 'Mock', roles: ['superadmin', 'auditor', 'user'] },
    ],
    [],
  );

  const visibleItems = items.filter((item) => {
    if (!item.roles) return true;
    if (!user) return false;
    return item.roles.includes(user.role);
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
    window.location.reload();
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="flex items-center gap-2 group">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center group-hover:scale-105 transition-transform">
                <svg className="h-5 w-5 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <span className="text-sm font-semibold tracking-tight">FreqHub</span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
              {visibleItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2 text-sm font-medium transition-all duration-200',
                      isActive 
                        ? 'bg-primary text-primary-foreground shadow-sm' 
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )
                  }
                  end
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              leftIcon={theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </Button>

            {user && (
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  cn(
                    'hidden rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground sm:block',
                    isActive && 'bg-muted text-foreground',
                  )
                }
              >
                {user.name || user.username} ({user.role})
              </NavLink>
            )}

            <Button variant="destructive" size="sm" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>

        <div className="border-t border-border md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-wrap gap-1 px-4 py-2" aria-label="Primary">
            {visibleItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(navLinkBase, isActive && 'bg-muted text-foreground')
                }
                end
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      <ToastViewport />

      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-4 text-center text-xs text-muted-foreground">
          <span>FreqHub v{appVersion}. All Rights Reserved.</span>
          <a
            href="https://github.com/hrodrig/freqhub"
            target="_blank"
            rel="noreferrer"
            className="text-foreground hover:underline"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
