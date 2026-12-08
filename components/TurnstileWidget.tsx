'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: 'auto' | 'light' | 'dark';
  size?: 'normal' | 'compact';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: () => void;
}

interface TurnstileApi {
  render: (
    container: string | HTMLElement,
    options: TurnstileRenderOptions
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onExpire: () => void;
  onError: () => void;
  resetKey?: number;
  disabled?: boolean;
}

const SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '').trim();
const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptLoadPromise: Promise<void> | null = null;

function ensureTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.turnstile) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-tulisin-turnstile="true"]'
    );
    if (existing) {
      if (window.turnstile) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          scriptLoadPromise = null;
          reject(new Error('Script load failed'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-tulisin-turnstile', 'true');
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Script load failed'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export function TurnstileWidget({
  onVerify,
  onExpire,
  onError,
  resetKey = 0,
  disabled = false,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  const onErrorRef = useRef(onError);

  const [widgetState, setWidgetState] = useState<
    'loading' | 'ready' | 'verified' | 'expired' | 'error'
  >('loading');
  const [remountSeq, setRemountSeq] = useState(0);

  onVerifyRef.current = onVerify;
  onExpireRef.current = onExpire;
  onErrorRef.current = onError;

  const handleManualReset = useCallback(() => {
    onExpireRef.current();
    if (window.turnstile && widgetIdRef.current) {
      try {
        setWidgetState('ready');
        window.turnstile.reset(widgetIdRef.current);
        return;
      } catch {
        // fallback ke render ulang container
      }
    }
    setWidgetState('loading');
    setRemountSeq((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!SITE_KEY) {
      setWidgetState('error');
      return;
    }

    let cancelled = false;

    ensureTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        containerRef.current.innerHTML = '';

        const widgetId = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          theme: 'auto',
          size: 'normal',
          callback: (token: string) => {
            if (cancelled) return;
            setWidgetState('verified');
            onVerifyRef.current(token);
          },
          'expired-callback': () => {
            if (cancelled) return;
            setWidgetState('expired');
            onExpireRef.current();
          },
          'error-callback': () => {
            if (cancelled) return;
            setWidgetState('error');
            onErrorRef.current();
          },
        });

        widgetIdRef.current = widgetId;
        if (!cancelled) {
          setWidgetState('ready');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWidgetState('error');
          onErrorRef.current();
        }
      });

    return () => {
      cancelled = true;
      if (window.turnstile && widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // abaikan saat unmount
        }
        widgetIdRef.current = null;
      }
    };
  }, [remountSeq]);

  useEffect(() => {
    if (resetKey === 0) return;
    if (window.turnstile && widgetIdRef.current) {
      try {
        setWidgetState('ready');
        window.turnstile.reset(widgetIdRef.current);
        return;
      } catch {
        // fallback render ulang
      }
    }
    setRemountSeq((prev) => prev + 1);
  }, [resetKey]);

  if (!SITE_KEY) {
    return (
      <div className="mt-4 rounded-2xl border border-[#F1A3A3] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]">
        Verifikasi keamanan belum dikonfigurasi oleh pemilik aplikasi.
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-col items-start gap-2">
      <div
        className={
          disabled ? 'pointer-events-none opacity-60 transition-opacity' : ''
        }
      >
        <div ref={containerRef} className="min-h-[65px]" />
      </div>

      {widgetState === 'expired' && (
        <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#F3D19E] bg-[#FFF8EB] px-3 py-2 text-xs font-semibold text-[#8A5300]">
          <span>Sesi verifikasi habis. Silakan muat ulang.</span>
          <button
            type="button"
            onClick={handleManualReset}
            disabled={disabled}
            className="shrink-0 rounded-full bg-[#8A5300] px-3 py-1 text-[11px] font-bold text-white disabled:opacity-50"
          >
            Muat ulang verifikasi
          </button>
        </div>
      )}

      {widgetState === 'error' && (
        <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#F1A3A3] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
          <span>Verifikasi manusia gagal, silakan coba lagi.</span>
          <button
            type="button"
            onClick={handleManualReset}
            disabled={disabled}
            className="shrink-0 rounded-full bg-[#991B1B] px-3 py-1 text-[11px] font-bold text-white disabled:opacity-50"
          >
            Muat ulang verifikasi
          </button>
        </div>
      )}
    </div>
  );
}
