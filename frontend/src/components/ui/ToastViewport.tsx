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

import { X } from 'lucide-react';

import { useToast } from '../../contexts/useToast.js';
import { Button } from './Button.js';
import { cn } from '../../utils/cn.js';

function variantClasses(variant: 'info' | 'success' | 'destructive') {
  switch (variant) {
    case 'success':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-50';
    case 'destructive':
      return 'border-red-500/30 bg-red-500/10 text-red-50';
    default:
      return 'border-border bg-background text-foreground';
  }
}

export function ToastViewport() {
  const { toasts, dismiss } = useToast();

  return (
    <div
      className="fixed right-4 top-4 z-[100] flex w-[min(420px,calc(100vw-2rem))] flex-col gap-2"
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            'rounded-lg border p-3 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80',
            variantClasses(t.variant),
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {t.title ? <div className="text-sm font-medium">{t.title}</div> : null}
              <div className="text-sm text-muted-foreground break-words">{t.message}</div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              title="Dismiss"
              leftIcon={<X className="h-4 w-4" />}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
