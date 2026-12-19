import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { auth } from '@/auth';
import { PageTransition } from '@/components/PageTransition';
import { getAllowedEmails, isOwnerEmail } from '@/lib/whitelist';

export const dynamic = 'force-dynamic';

export default async function AdminWhitelistPage() {
  const session = await auth();
  const userEmail = session?.user?.email;

  if (!userEmail || !isOwnerEmail(userEmail)) {
    redirect('/login');
  }

  const allowedEmails = getAllowedEmails();

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)]">
      <header className="ios-glass sticky top-0 z-30 border-b border-[var(--line)]">
        <div className="mx-auto flex min-h-[48px] max-w-[960px] items-center justify-between gap-2 px-3 py-1.5 sm:min-h-[56px] sm:gap-3 sm:px-6 sm:py-2 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/"
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:px-2.5 sm:text-xs"
            >
              <ArrowLeft size={13} /> Overview
            </Link>
            <h1 className="font-display text-[15px] font-semibold sm:text-lg">
              Admin Whitelist
            </h1>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-ready-fg)] sm:gap-1.5 sm:px-2.5 sm:text-xs">
            <ShieldCheck size={12} /> Owner
          </span>
        </div>
      </header>

      <PageTransition>
        <main className="mx-auto max-w-[960px] space-y-3 px-3 py-3 sm:space-y-4 sm:px-6 sm:py-4 lg:px-8">
        <section className="noria-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-3 py-2.5 sm:px-4 sm:py-3.5 lg:px-5">
            <div>
              <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
                Daftar ALLOWED_EMAILS Aktif
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Hanya email pada tabel ini yang diizinkan masuk dan mengakses Gemini API.
              </p>
            </div>
            <span className="mono rounded-full border border-[var(--line)] bg-[var(--bg)] px-3 py-1 text-xs font-semibold text-[var(--ink)]">
              {allowedEmails.length} akun
            </span>
          </div>

          {allowedEmails.length === 0 ? (
            <div className="p-5">
              <p className="rounded-xl border border-[var(--status-low-border)] bg-[var(--status-low-bg)] px-4 py-3 text-xs font-semibold text-[var(--status-low-fg)]">
                ALLOWED_EMAILS kosong — mode fail-closed aktif (semua login ditolak).
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--bg)] text-[11px] text-[var(--muted)] sm:text-xs">
                    <th className="mono px-3 py-2 font-semibold sm:px-4 sm:py-2.5">#</th>
                    <th className="px-3 py-2 font-semibold sm:px-4 sm:py-2.5">Email</th>
                    <th className="px-3 py-2 font-semibold sm:px-4 sm:py-2.5">Peran</th>
                    <th className="px-3 py-2 font-semibold sm:px-4 sm:py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {allowedEmails.map((email, idx) => (
                    <tr key={email} className="hover:bg-[var(--bg)]">
                      <td className="mono px-3 py-2 text-xs text-[var(--muted)] sm:px-4 sm:py-2.5">
                        {idx + 1}
                      </td>
                      <td className="mono px-3 py-2 text-xs font-medium text-[var(--ink)] sm:px-4 sm:py-2.5">
                        {email}
                      </td>
                      <td className="px-3 py-2 sm:px-4 sm:py-2.5">
                        {idx === 0 ? (
                          <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-fg)] sm:px-2.5 sm:text-[11px]">
                            Owner
                          </span>
                        ) : (
                          <span className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)] sm:px-2.5 sm:text-[11px]">
                            Anggota
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 sm:px-4 sm:py-2.5">
                        <span className="rounded-full border border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-ready-fg)] sm:px-2.5 sm:text-[11px]">
                          Diizinkan
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="noria-card p-3 sm:p-4 lg:p-5">
          <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] sm:text-[15px]">
            Cara Menambah atau Menghapus Email
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Demi keamanan, file environment tidak diubah langsung dari browser.
          </p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-relaxed text-[var(--ink)]">
            <li>
              Buka file <code className="mono rounded bg-[var(--bg)] px-1.5 py-0.5">.env.local</code> di{' '}
              <code className="mono rounded bg-[var(--bg)] px-1.5 py-0.5">C:\laragon\www\tulisin</code>.
            </li>
            <li>
              Ubah variabel <code className="mono rounded bg-[var(--bg)] px-1.5 py-0.5">ALLOWED_EMAILS</code> dipisahkan koma (urutan pertama adalah Owner):
              <pre className="mono mt-1.5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 text-[11px]">
{`ALLOWED_EMAILS="${allowedEmails[0] || 'owner@gmail.com'},teman@gmail.com"`}
              </pre>
            </li>
            <li>
              Simpan file lalu restart server Next.js (<code className="mono rounded bg-[var(--bg)] px-1.5 py-0.5">npm run dev</code> / <code className="mono rounded bg-[var(--bg)] px-1.5 py-0.5">npm run start</code>).
            </li>
          </ol>

          <div className="mt-3 flex flex-wrap gap-2 sm:mt-4">
            <Link
              href="/pengaturan"
              className="inline-flex min-h-[36px] items-center rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--ink)] hover:bg-[var(--surface-hover)] sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              Ke Pengaturan
            </Link>
            <Link
              href="/tulis"
              className="inline-flex min-h-[36px] items-center rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:rounded-xl sm:px-3.5 sm:text-sm"
            >
              Buka Studio Tulis
            </Link>
          </div>
        </section>
        </main>
      </PageTransition>
    </div>
  );
}
