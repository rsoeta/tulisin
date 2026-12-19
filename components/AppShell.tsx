'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FileText,
  LayoutDashboard,
  Lightbulb,
  PenLine,
  Plus,
  Settings,
} from 'lucide-react';
import { useMotionSettings } from './MotionProvider';
import { PageTransition } from './PageTransition';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export interface ToastNotice {
  message: string;
  tone?: 'neutral' | 'error' | 'success';
}

interface AppShellProps {
  title: string;
  subtitle?: string;
  enableLargeTitle?: boolean;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  toast?: ToastNotice | string | null;
  children: React.ReactNode;
}

const MOBILE_NAV = [
  { href: '/', label: 'Overview', Icon: LayoutDashboard },
  { href: '/tulis', label: 'Tulis', Icon: PenLine },
  { href: '/ide', label: 'Ide', Icon: Lightbulb },
  { href: '/draft', label: 'Draft', Icon: FileText },
  { href: '/pengaturan', label: 'Setelan', Icon: Settings },
] as const;

export function AppShell({
  title,
  subtitle,
  enableLargeTitle = false,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  toast,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const { isFull, isOff, spring, iosEase } = useMotionSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsedTitle, setCollapsedTitle] = useState(false);
  const collapsedRef = useRef(false);

  useEffect(() => {
    if (!enableLargeTitle) {
      collapsedRef.current = true;
      setCollapsedTitle(true);
      return;
    }

    let rafId = 0;
    const checkScroll = () => {
      rafId = 0;
      const next = window.scrollY > 40;
      if (next !== collapsedRef.current) {
        collapsedRef.current = next;
        setCollapsedTitle(next);
      }
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(checkScroll);
    };

    checkScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, [enableLargeTitle]);

  const normalizedToast: ToastNotice | null =
    typeof toast === 'string'
      ? toast
        ? { message: toast, tone: 'neutral' }
        : null
      : toast ?? null;

  function isActive(href: string): boolean {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-[100dvh] w-full bg-[var(--bg)] text-[var(--ink)]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={title}
          subtitle={enableLargeTitle ? undefined : subtitle}
          compactTitleVisible={!enableLargeTitle || collapsedTitle || !isFull}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <PageTransition className="flex flex-1 flex-col">
          <main className="mx-auto w-full max-w-[1360px] flex-1 px-3 pb-20 pt-3 sm:px-6 sm:pt-4 lg:px-8 md:pb-8">
            {enableLargeTitle && (
              <motion.div
                animate={
                  isFull
                    ? {
                        opacity: collapsedTitle ? 0.25 : 1,
                        y: collapsedTitle ? -6 : 0,
                        scale: collapsedTitle ? 0.97 : 1,
                      }
                    : { opacity: 1 }
                }
                transition={
                  isFull ? { duration: 0.18, ease: iosEase } : { duration: 0 }
                }
                style={{ transformOrigin: 'left top' }}
                className="mb-2.5 sm:mb-4"
              >
                <h2 className="font-display text-[19px] font-semibold leading-tight tracking-tight text-[var(--ink)] sm:text-[26px]">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[var(--muted)] sm:mt-1 sm:text-sm">{subtitle}</p>
                )}
              </motion.div>
            )}
            {children}
          </main>
        </PageTransition>
      </div>

      {/* Floating + Draft Baru on mobile with haptic tap */}
      <motion.div
        whileTap={isFull ? { scale: 0.96 } : undefined}
        className="fixed bottom-[64px] right-3 z-30 sm:hidden"
      >
        <Link
          href="/tulis?new=1"
          aria-label="Draft Baru"
          className="flex min-h-[34px] items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold leading-tight text-[var(--accent-fg)] shadow-lg"
        >
          <Plus size={14} />
          <span>Draft Baru</span>
        </Link>
      </motion.div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigasi bawah"
        className="ios-glass fixed bottom-0 left-0 right-0 z-30 flex items-stretch justify-between border-t border-[var(--line)] px-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 md:hidden"
      >
        {MOBILE_NAV.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[36px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-0.5 text-[10px] font-semibold ${
                active ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
              }`}
            >
              <span className="relative flex h-6 w-8 items-center justify-center rounded-full">
                {active &&
                  (isFull ? (
                    <motion.span
                      layoutId="mobile-bottom-pill"
                      transition={spring}
                      className="absolute inset-0 rounded-full bg-[var(--accent-soft)]"
                    />
                  ) : (
                    <span className="absolute inset-0 rounded-full bg-[var(--accent-soft)]" />
                  ))}
                <item.Icon size={15} className="relative z-10" />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom-right Glass Toast */}
      <AnimatePresence>
        {normalizedToast?.message && (
          <motion.div
            key={normalizedToast.message}
            role="status"
            aria-live="polite"
            initial={
              isOff ? false : isFull ? { opacity: 0, y: 12, scale: 0.98 } : { opacity: 0 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              isOff ? undefined : isFull ? { opacity: 0, y: 8, scale: 0.98 } : { opacity: 0 }
            }
            transition={
              isFull ? { duration: 0.18, ease: iosEase } : { duration: isOff ? 0 : 0.14 }
            }
            className={`ios-glass fixed bottom-[70px] right-3 z-50 max-w-[320px] rounded-xl border px-3 py-2 text-[11px] font-semibold shadow-xl sm:bottom-6 sm:right-6 sm:max-w-[340px] sm:rounded-2xl sm:px-4 sm:py-3 sm:text-xs ${
              normalizedToast.tone === 'error'
                ? 'border-[var(--status-low-border)] bg-[var(--status-low-bg)] text-[var(--status-low-fg)]'
                : normalizedToast.tone === 'success'
                  ? 'border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] text-[var(--status-ready-fg)]'
                  : 'border-[var(--line-strong)] text-[var(--ink)]'
            }`}
          >
            {normalizedToast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
