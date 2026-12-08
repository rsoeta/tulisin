'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Plus, Search } from 'lucide-react';
import { useTypography } from '@/hooks/useTypography';
import { useMotionSettings } from './MotionProvider';

interface TopbarProps {
  title: string;
  subtitle?: string;
  compactTitleVisible?: boolean;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  onOpenMobileMenu: () => void;
}

export function Topbar({
  title,
  subtitle,
  compactTitleVisible = true,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Cari draft atau ide…',
  onOpenMobileMenu,
}: TopbarProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { meta } = useTypography();
  const { isFull, isOff, iosEase } = useMotionSettings();
  const [localSearch, setLocalSearch] = useState(searchQuery ?? '');

  const displayName =
    meta?.name || session?.user?.name || session?.user?.email || 'Penulis';
  const avatar = meta?.image || session?.user?.image || '';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'T';

  const currentVal = onSearchChange ? (searchQuery ?? '') : localSearch;

  function handleSearchInput(val: string) {
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setLocalSearch(val);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!onSearchChange && localSearch.trim()) {
      router.push(`/draft?q=${encodeURIComponent(localSearch.trim())}`);
    }
  }

  return (
    <header className="ios-glass sticky top-0 z-30 border-b border-[var(--line)]">
      <div className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] md:hidden"
          >
            <Menu size={18} />
          </button>

          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              {compactTitleVisible ? (
                <motion.div
                  key={title}
                  initial={
                    isOff
                      ? false
                      : isFull
                        ? { opacity: 0, y: 6 }
                        : { opacity: 0 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    isOff
                      ? undefined
                      : isFull
                        ? { opacity: 0, y: -6 }
                        : { opacity: 0 }
                  }
                  transition={{
                    duration: isOff ? 0 : isFull ? 0.22 : 0.14,
                    ease: iosEase,
                  }}
                >
                  <h1 className="font-display truncate text-base font-semibold text-[var(--ink)] sm:text-lg">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="hidden truncate text-xs text-[var(--muted)] sm:block">
                      {subtitle}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="collapsed-placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: isOff ? 0 : 0.16 }}
                  className="mono text-[11px] uppercase tracking-wider text-[var(--muted)]"
                >
                  Tulisin Workspace
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <form
            onSubmit={handleSearchSubmit}
            className="relative hidden sm:block"
          >
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <label htmlFor="topbar-search" className="sr-only">
              Cari draft atau ide
            </label>
            <input
              id="topbar-search"
              type="search"
              value={currentVal}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-[190px] rounded-xl border border-[var(--line)] bg-[var(--bg)] pl-9 pr-3 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] lg:w-[220px]"
            />
          </form>

          <motion.div
            whileTap={isFull ? { scale: 0.96 } : undefined}
            className="hidden sm:block"
          >
            <Link
              href="/tulis?new=1"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold leading-tight text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Plus size={15} />
              <span>Draft Baru</span>
            </Link>
          </motion.div>

          <Link
            href="/pengaturan"
            title={`Pengaturan (${displayName})`}
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--line)] bg-[var(--bg)]"
          >
            {avatar ? (
              <img
                src={avatar}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-xs font-bold text-[var(--ink)]">
                {initial}
              </span>
            )}
          </Link>
        </div>
      </div>

      {onSearchChange && (
        <div className="border-t border-[var(--line)] px-4 py-2 sm:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <label htmlFor="topbar-search-mobile" className="sr-only">
              Cari draft atau ide
            </label>
            <input
              id="topbar-search-mobile"
              type="search"
              value={currentVal}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] pl-9 pr-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] sm:h-10"
            />
          </form>
        </div>
      )}
    </header>
  );
}
