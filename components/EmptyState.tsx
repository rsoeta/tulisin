'use client';

import React from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  Icon?: React.ComponentType<{ size?: number; className?: string }>;
}

export function EmptyState({
  title = 'Belum ada draft',
  description = 'Mulai dari satu ide singkat, lalu biarkan AI membantu menyusun draft pertamamu.',
  actionLabel = 'Buat Draft Pertama',
  actionHref = '/tulis?new=1',
  onAction,
  Icon = FileText,
}: EmptyStateProps) {
  return (
    <div className="noria-card flex flex-col items-center justify-center p-4 text-center sm:p-6">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] sm:h-10 sm:w-10">
        <Icon size={18} />
      </span>
      <h3 className="font-display mt-2.5 text-[14px] font-semibold text-[var(--ink)] sm:mt-3 sm:text-[15px]">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--muted)] sm:mt-1.5 sm:text-sm">
        {description}
      </p>

      {actionLabel &&
        (onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="mt-3 inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] sm:mt-4 sm:rounded-xl sm:px-3.5 sm:text-sm"
          >
            {actionLabel}
          </button>
        ) : (
          <Link
            href={actionHref}
            className="mt-3 inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] sm:mt-4 sm:rounded-xl sm:px-3.5 sm:text-sm"
          >
            {actionLabel}
          </Link>
        ))}
    </div>
  );
}
