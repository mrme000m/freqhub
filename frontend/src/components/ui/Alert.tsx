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

import { type ReactNode } from 'react';
import { cn } from '../../utils/cn.js';

type AlertVariant = 'info' | 'destructive';

export function Alert({
  title,
  children,
  variant = 'info',
  className,
}: {
  title?: string;
  children: ReactNode;
  variant?: AlertVariant;
  className?: string;
}) {
  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        variant === 'destructive'
          ? 'border-destructive/40 bg-destructive text-destructive-foreground'
          : 'border-border bg-muted text-foreground',
        className,
      )}
    >
      {title ? <div className="mb-1 font-medium">{title}</div> : null}
      {children}
    </div>
  );
}
