'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { motion } from 'framer-motion';
import { useMotionSettings } from '@/components/MotionProvider';
import { TurnstileWidget } from '@/components/TurnstileWidget';

const ACCESS_DENIED_MSG =
  'Akun Google ini tidak diizinkan masuk ke Tulisin. Hubungi pemilik untuk minta akses.';
const TURNSTILE_FAILED_MSG = 'Verifikasi manusia gagal, silakan coba lagi.';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isFull, isOff, iosEase } = useMotionSettings();
  const urlError = searchParams.get('error');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState(
    urlError === 'AccessDenied' ? ACCESS_DENIED_MSG : ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [turnstileFailCount, setTurnstileFailCount] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (urlError === 'AccessDenied') {
      setErrorMsg(ACCESS_DENIED_MSG);
    }
  }, [urlError]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setTimeout(() => {
      setCooldownSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldownSec]);

  const registerTurnstileFailure = useCallback(() => {
    setTurnstileFailCount((prev) => {
      const next = prev + 1;
      if (next >= 3) {
        setCooldownSec(5);
        return 0;
      }
      return next;
    });
  }, []);

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
    setTurnstileFailCount(0);
    setErrorMsg((prev) => (prev === TURNSTILE_FAILED_MSG ? '' : prev));
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    setTurnstileToken('');
  }, []);

  const handleTurnstileError = useCallback(() => {
    setTurnstileToken('');
    setErrorMsg(TURNSTILE_FAILED_MSG);
    registerTurnstileFailure();
  }, [registerTurnstileFailure]);

  async function handleCredentialsLogin(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting || cooldownSec > 0) return;
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Email dan password wajib diisi.');
      return;
    }

    if (!turnstileToken) {
      setErrorMsg(TURNSTILE_FAILED_MSG);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        turnstileToken,
        redirect: false,
      });

      if (!res || res.error) {
        setTurnstileToken('');
        setTurnstileResetKey((prev) => prev + 1);

        if (res?.status === 429) {
          setErrorMsg(
            'Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit.'
          );
        } else if (
          res?.status === 403 ||
          res?.code === 'TURNSTILE_FAILED'
        ) {
          setErrorMsg(TURNSTILE_FAILED_MSG);
          registerTurnstileFailure();
        } else if (
          res?.error === 'AccessDenied' ||
          res?.code === 'ACCESS_DENIED'
        ) {
          setErrorMsg(ACCESS_DENIED_MSG);
          router.replace('/login?error=AccessDenied');
        } else {
          setErrorMsg('Email atau password salah');
        }
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setTurnstileToken('');
      setTurnstileResetKey((prev) => prev + 1);
      setErrorMsg('Gagal menghubungi server login.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleGoogleLogin() {
    setErrorMsg('');
    signIn('google', { callbackUrl: '/' });
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)]">
      <div className="mx-auto grid min-h-[100dvh] max-w-[1120px] grid-cols-1 lg:grid-cols-12">
        {/* Left Branding & Quote */}
        <section className="flex flex-col justify-between border-b border-[var(--line)] bg-[var(--surface)] px-4 py-4 sm:px-6 sm:py-6 lg:col-span-5 lg:border-b-0 lg:border-r lg:px-8 lg:py-10">
          <div>
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="font-display flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-base font-bold text-[var(--accent-fg)] sm:h-9 sm:w-9 sm:rounded-xl sm:text-lg">
                T
              </span>
              <span className="font-display text-lg font-semibold sm:text-xl">Tulisin</span>
            </Link>

            <h1 className="font-display mt-3 text-[19px] font-semibold leading-tight sm:mt-6 sm:text-[26px]">
              Meja tulis tenang untuk ide dan artikelmu.
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)] sm:mt-2.5 sm:text-sm">
              Semua ide, draft, skor kualitas, dan setelan tipografi tersimpan
              terpisah per akun.
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 sm:mt-6 sm:p-4">
            <blockquote className="quote text-[15px] leading-snug text-[var(--ink)] sm:text-xl">
              “Satu ide yang ditulis hari ini jauh lebih bernilai daripada seratus
              konsep sempurna yang hanya disimpan di kepala.”
            </blockquote>
            <p className="mono mt-2 text-[10px] uppercase tracking-wider text-[var(--muted)] sm:mt-2.5 sm:text-[11px]">
              WORKSPACE PRIBADI · WHITELIST AKTIF
            </p>
          </div>
        </section>

        {/* Right Form + Turnstile */}
        <main className="flex items-center justify-center px-3 py-4 sm:px-6 sm:py-6 lg:col-span-7">
          <motion.div
            initial={isOff ? false : isFull ? { opacity: 0, y: 8 } : { opacity: 0 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: isOff ? 0 : isFull ? 0.2 : 0.14, ease: iosEase }}
            className="noria-card w-full max-w-[420px] p-4 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--ink)] sm:text-lg">
                Masuk
              </h2>
              <span className="mono rounded-full border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[10px] text-[var(--muted)] sm:px-2.5 sm:text-[11px]">
                AUTH
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--muted)] sm:text-xs">
              Gunakan akun Google yang diizinkan atau email + password.
            </p>

            {/* Google OAuth button — intentionally NO Turnstile here */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="mt-3 flex min-h-[36px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--ink)] transition-colors hover:bg-[var(--surface-hover)] sm:mt-4 sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E94E3B] text-xs font-black text-white">
                G
              </span>
              <span>Masuk dengan Google</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[var(--muted)]">
              <span className="h-px flex-1 bg-[var(--line)]" />
              <span>atau dengan email</span>
              <span className="h-px flex-1 bg-[var(--line)]" />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[var(--status-low-border)] bg-[var(--status-low-bg)] px-4 py-3 text-xs font-semibold text-[var(--status-low-fg)]"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCredentialsLogin} className="flex flex-col">
              <label htmlFor="login-email" className="text-xs font-semibold">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />

              <label
                htmlFor="login-password"
                className="mt-3 block text-xs font-semibold sm:mt-3.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />

              <TurnstileWidget
                onVerify={handleTurnstileVerify}
                onExpire={handleTurnstileExpire}
                onError={handleTurnstileError}
                resetKey={turnstileResetKey}
                disabled={isSubmitting || cooldownSec > 0}
              />

              {cooldownSec > 0 && (
                <p className="mt-2 text-xs font-semibold text-[var(--status-low-fg)]">
                  Terlalu banyak kegagalan verifikasi (
                  {turnstileFailCount === 0 ? 3 : turnstileFailCount}x). Coba lagi
                  dalam {cooldownSec} detik.
                </p>
              )}

              <motion.button
                whileTap={
                  isFull && !isSubmitting && Boolean(turnstileToken) && cooldownSec === 0
                    ? { scale: 0.96 }
                    : undefined
                }
                type="submit"
                disabled={isSubmitting || !turnstileToken || cooldownSec > 0}
                className="mt-3.5 min-h-[36px] rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50 sm:mt-4 sm:rounded-xl sm:px-3.5 sm:text-sm"
              >
                {cooldownSec > 0
                  ? `Tunggu ${cooldownSec} detik…`
                  : isSubmitting
                    ? 'Memeriksa…'
                    : 'Masuk'}
              </motion.button>
            </form>

            <p className="mt-5 text-center text-xs text-[var(--muted)]">
              Belum punya akun?{' '}
              <Link
                href="/register"
                className="font-semibold text-[var(--accent)] underline"
              >
                Daftar sekarang
              </Link>
            </p>
          </motion.div>
        </main>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
