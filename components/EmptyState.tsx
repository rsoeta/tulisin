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
    <div className="noria-card flex flex-col items-center justify-center p-5 text-center sm:p-6">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]">
        <Icon size={20} />
      </span>
      <h3 className="font-display mt-3 text-[15px] font-semibold text-[var(--ink)]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
        {description}
      </p>

      {actionLabel &&
        (onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold leading-tight text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-[36px]"
          >
            {actionLabel}
          </button>
        ) : (
          <Link
            href={actionHref}
            className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold leading-tight text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] sm:min-h-[36px]"
          >
            {actionLabel}
          </Link>
        ))}
    </div>
  );
}
