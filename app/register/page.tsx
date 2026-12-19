'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { motion } from 'framer-motion';
import { useMotionSettings } from '@/components/MotionProvider';
import { TurnstileWidget } from '@/components/TurnstileWidget';

const TURNSTILE_FAILED_MSG = 'Verifikasi manusia gagal, silakan coba lagi.';

export default function RegisterPage() {
  const router = useRouter();
  const { isFull, isOff, iosEase } = useMotionSettings();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [turnstileFailCount, setTurnstileFailCount] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);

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

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting || cooldownSec > 0) return;
    setErrorMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Nama minimal 2 karakter.');
      return;
    }
    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setErrorMsg(
        'Password minimal 8 karakter dan wajib mengandung huruf serta angka.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }
    if (!turnstileToken) {
      setErrorMsg(TURNSTILE_FAILED_MSG);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          turnstileToken,
        }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setTurnstileToken('');
        setTurnstileResetKey((prev) => prev + 1);
        const serverErr = String(json?.error || '');
        if (res.status === 403 && serverErr.toLowerCase().includes('turnstile')) {
          setErrorMsg(TURNSTILE_FAILED_MSG);
          registerTurnstileFailure();
        } else {
          setErrorMsg(serverErr || 'Gagal mendaftar. Coba lagi.');
        }
        return;
      }

      const loginRes = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        postRegisterToken: String(json.data?.postRegisterToken || ''),
        redirect: false,
      });

      if (!loginRes || loginRes.error) {
        router.push('/login');
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setTurnstileToken('');
      setTurnstileResetKey((prev) => prev + 1);
      setErrorMsg('Gagal menghubungi server pendaftaran.');
    } finally {
      setIsSubmitting(false);
    }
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
              Buat akun tulisanmu sendiri.
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)] sm:mt-2.5 sm:text-sm">
              Draft, evaluasi skor, dan preferensi tipografi tersimpan aman di
              PostgreSQL khusus untuk akunmu.
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 sm:mt-6 sm:p-4">
            <blockquote className="quote text-[15px] leading-snug text-[var(--ink)] sm:text-xl">
              “Menulis pelan-pelan tetap sampai, asalkan setiap paragraf punya
              suara yang kamu kenal sendiri.”
            </blockquote>
            <p className="mono mt-2 text-[10px] uppercase tracking-wider text-[var(--muted)] sm:mt-2.5 sm:text-[11px]">
              PENDAFTARAN TERBATAS WHITELIST
            </p>
          </div>
        </section>

        {/* Right Register Form */}
        <main className="flex items-center justify-center px-3 py-4 sm:px-6 sm:py-6 lg:col-span-7">
          <motion.div
            initial={isOff ? false : isFull ? { opacity: 0, y: 8 } : { opacity: 0 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: isOff ? 0 : isFull ? 0.2 : 0.14, ease: iosEase }}
            className="noria-card w-full max-w-[420px] p-4 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--ink)] sm:text-lg">
                Daftar Akun
              </h2>
              <span className="mono rounded-full border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[10px] text-[var(--muted)] sm:px-2.5 sm:text-[11px]">
                REGISTER
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--muted)] sm:text-xs">
              Hanya email yang masuk whitelist pemilik yang dapat mendaftar.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-[var(--status-low-border)] bg-[var(--status-low-bg)] px-3 py-2 text-xs font-semibold text-[var(--status-low-fg)] sm:mt-4 sm:rounded-xl sm:px-3.5 sm:py-2.5"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-3 flex flex-col sm:mt-4">
              <label htmlFor="reg-name" className="text-xs font-semibold">
                Nama
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />

              <label
                htmlFor="reg-email"
                className="mt-3 block text-xs font-semibold sm:mt-3.5"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />

              <label
                htmlFor="reg-password"
                className="mt-3 block text-xs font-semibold sm:mt-3.5"
              >
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 karakter (huruf + angka)"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] sm:mt-1.5 sm:h-10 sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
              />

              <label
                htmlFor="reg-confirm"
                className="mt-3 block text-xs font-semibold sm:mt-3.5"
              >
                Konfirmasi Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password"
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
                    ? 'Mendaftarkan…'
                    : 'Daftar & Masuk'}
              </motion.button>
            </form>

            <p className="mt-5 text-center text-xs text-[var(--muted)]">
              Sudah punya akun?{' '}
              <Link
                href="/login"
                className="font-semibold text-[var(--accent)] underline"
              >
                Masuk di sini
              </Link>
            </p>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
