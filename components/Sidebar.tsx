'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Moon,
  PenLine,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useTypography } from '@/hooks/useTypography';
import { clearCachedUiPrefs } from '@/lib/typography';
import { useMotionSettings } from './MotionProvider';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  href: string;
  label: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  ownerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Overview', Icon: LayoutDashboard },
  { href: '/tulis', label: 'Tulis', Icon: PenLine },
  { href: '/ide', label: 'Ide Saya', Icon: Lightbulb },
  { href: '/draft', label: 'Draft', Icon: FileText },
  { href: '/jadwal', label: 'Jadwal & Arsip', Icon: CalendarDays },
  { href: '/pengaturan', label: 'Pengaturan', Icon: Settings },
  { href: '/admin/whitelist', label: 'Admin', Icon: ShieldCheck, ownerOnly: true },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { settings, meta, toggleTheme } = useTypography();
  const { isFull, isOff, spring, iosEase } = useMotionSettings();
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const isOwner = Boolean(meta?.isOwner);
  const visibleItems = NAV_ITEMS.filter((item) => !item.ownerOnly || isOwner);
  const displayName =
    meta?.name || session?.user?.name || session?.user?.email || 'Penulis';
  const email = meta?.email || session?.user?.email || '';
  const avatar = meta?.image || session?.user?.image || '';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'T';

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function handleLogout() {
    clearCachedUiPrefs();
    signOut({ callbackUrl: '/login' });
  }

  const renderContent = (compact: boolean, showCollapseBtn = false) => (
    <div className="ios-glass flex h-full flex-col justify-between px-2.5 py-3">
      <div>
        <div
          className={`flex items-center ${
            compact ? 'justify-center' : 'justify-between px-1.5'
          } pb-3`}
        >
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2"
            title="Tulisin"
          >
            <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-base font-bold text-[var(--accent-fg)]">
              T
            </span>
            {!compact && (
              <div className="min-w-0">
                <span className="font-display block text-base font-bold leading-none text-[var(--ink)]">
                  Tulisin
                </span>
                <span className="mono block pt-0.5 text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Studio Artikel
                </span>
              </div>
            )}
          </Link>

          {showCollapseBtn && (
            <button
              type="button"
              onClick={() => setDesktopCollapsed((c) => !c)}
              aria-label={compact ? 'Perluas sidebar' : 'Perkecil sidebar'}
              title={compact ? 'Perluas sidebar' : 'Perkecil sidebar'}
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)] lg:inline-flex"
            >
              {compact ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>
          )}

          {mobileOpen && !compact && !showCollapseBtn && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--ink)] md:hidden"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav aria-label="Menu utama" className="mt-2 flex flex-col gap-1">
          {visibleItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                title={compact ? item.label : undefined}
                className={`relative flex min-h-[36px] items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-colors sm:gap-2.5 sm:rounded-xl sm:px-3 sm:py-2 ${
                  compact ? 'justify-center px-0' : ''
                } ${
                  active
                    ? 'text-[var(--accent-soft-ink)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                }`}
              >
                {active &&
                  (isFull ? (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={spring}
                      className="absolute inset-0 rounded-xl bg-[var(--accent-soft)]"
                    />
                  ) : (
                    <span className="absolute inset-0 rounded-xl bg-[var(--accent-soft)]" />
                  ))}
                <item.Icon size={18} className="relative z-10 shrink-0" />
                {!compact && (
                  <span className="relative z-10 truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[var(--line)] pt-3">
        <button
          type="button"
          onClick={toggleTheme}
          title={
            settings.theme === 'dark'
              ? 'Ganti ke Mode Terang'
              : 'Ganti ke Mode Gelap'
          }
          className={`flex min-h-[34px] w-full items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:min-h-[36px] sm:rounded-xl sm:px-3 ${
            compact ? 'justify-center px-0' : 'justify-between'
          }`}
        >
          <span className="flex items-center gap-2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={settings.theme}
                initial={
                  isFull ? { rotate: -90, scale: 0.7, opacity: 0 } : undefined
                }
                animate={
                  isFull ? { rotate: 0, scale: 1, opacity: 1 } : undefined
                }
                exit={
                  isFull ? { rotate: 90, scale: 0.7, opacity: 0 } : undefined
                }
                transition={{ duration: 0.2, ease: iosEase }}
                className="flex items-center justify-center"
              >
                {settings.theme === 'dark' ? (
                  <Sun size={16} />
                ) : (
                  <Moon size={16} />
                )}
              </motion.span>
            </AnimatePresence>
            {!compact && (
              <span>
                {settings.theme === 'dark' ? 'Mode Gelap' : 'Mode Terang'}
              </span>
            )}
          </span>
          {!compact && (
            <span className="mono rounded-md bg-[var(--surface)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
              {settings.theme === 'dark' ? 'DARK' : 'LIGHT'}
            </span>
          )}
        </button>

        <div
          className={`flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-2 sm:gap-2.5 sm:rounded-2xl sm:p-2.5 ${
            compact ? 'justify-center' : ''
          }`}
        >
          {avatar ? (
            <img
              src={avatar}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full border border-[var(--line)] object-cover"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-soft-ink)]">
              {initial}
            </span>
          )}

          {!compact && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--ink)]">
                {displayName}
              </p>
              {email && (
                <p className="mono truncate text-[10px] text-[var(--muted)]">
                  {email}
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Keluar"
          className={`flex min-h-[34px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--status-low-bg)] hover:text-[var(--status-low-fg)] sm:min-h-[36px] sm:rounded-xl sm:px-3 ${
            compact ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut size={16} className="shrink-0" />
          {!compact && <span>Keluar</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar with smooth spring width transition */}
      <motion.aside
        animate={{ width: desktopCollapsed ? 68 : 232 }}
        transition={isFull ? spring : { duration: isOff ? 0 : 0.15 }}
        className="hidden shrink-0 border-r border-[var(--line)] lg:block"
      >
        <div className="sticky top-0 h-[100dvh]">
          {renderContent(desktopCollapsed, true)}
        </div>
      </motion.aside>

      {/* Tablet icon-only sidebar */}
      <aside className="hidden w-[68px] shrink-0 border-r border-[var(--line)] md:block lg:hidden">
        <div className="sticky top-0 h-[100dvh]">{renderContent(true)}</div>
      </aside>

      {/* Mobile slide-over drawer with animated backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: isOff ? 0 : 0.22 }}
              className="fixed inset-0 bg-black/[0.32] backdrop-blur-[4px]"
              onClick={onCloseMobile}
              aria-hidden="true"
            />
            <motion.div
              initial={isOff ? false : { x: -260, opacity: 0.7 }}
              animate={{ x: 0, opacity: 1 }}
              exit={isOff ? undefined : { x: -260, opacity: 0.7 }}
              transition={
                isFull ? spring : { duration: isOff ? 0 : 0.15 }
              }
              className="relative z-10 h-full w-[236px] max-w-[80vw] border-r border-[var(--line)] shadow-2xl"
            >
              {renderContent(false)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
