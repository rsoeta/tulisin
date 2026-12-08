'use client';

import React, { useState } from 'react';
import { Bell, Check, Copy } from 'lucide-react';
import { IdeaRecord, ResultRecord } from '@/lib/types';

interface JadwalViewProps {
  title: string;
  content: string;
  onCopyAndOpenFacebook: () => void;
  onMarkPosted: () => void;
  isMarkedPosted: boolean;
}

export function JadwalView({
  title,
  content,
  onCopyAndOpenFacebook,
  onMarkPosted,
  isMarkedPosted,
}: JadwalViewProps) {
  const [dateVal, setDateVal] = useState('2026-12-07');
  const [timeVal, setTimeVal] = useState('19:00');
  const [reminder, setReminder] = useState(true);

  return (
    <section className="noria-card p-4 lg:p-5">
      <h2 className="font-display text-[15px] font-semibold text-[var(--ink)]">
        Jadwal Posting
      </h2>
      <p className="mt-0.5 text-xs text-[var(--muted)]">
        Siapkan momen terbaik untuk dibaca audiens Facebook.
      </p>

      <div className="mt-3.5 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[var(--ink)]">
            Tanggal
            <input
              type="date"
              value={dateVal}
              onChange={(e) => setDateVal(e.target.value)}
              className="mono mt-1.5 h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] sm:h-10"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--ink)]">
            Jam
            <input
              type="time"
              value={timeVal}
              onChange={(e) => setTimeVal(e.target.value)}
              className="mono mt-1.5 h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] sm:h-10"
            />
          </label>
        </div>

        <label className="mt-3 flex min-h-[40px] items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--ink)] sm:min-h-[36px]">
          <span className="flex items-center gap-2">
            <Bell size={15} /> Pengingat sebelum posting
          </span>
          <input
            type="checkbox"
            checked={reminder}
            onChange={(e) => setReminder(e.target.checked)}
            className="h-5 w-9 accent-[var(--accent)]"
          />
        </label>
      </div>

      <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
        Pratinjau draft
      </h3>
      <article className="mt-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3.5">
        <p className="mono text-[11px] font-medium text-[var(--muted)]">
          {dateVal} · {timeVal} WIB
        </p>
        <h4 className="font-display mt-1.5 text-[15px] font-semibold text-[var(--ink)]">
          {title}
        </h4>
        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
          {content
            ? `${content.slice(0, 420)}${content.length > 420 ? '…' : ''}`
            : 'Belum ada isi draft terpilih.'}
        </p>
      </article>

      <div className="mt-3.5 flex flex-col gap-2">
        <button
          type="button"
          onClick={onCopyAndOpenFacebook}
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] sm:min-h-[36px]"
        >
          <Copy size={15} /> Salin Draft dan Buka Facebook
        </button>

        <button
          type="button"
          onClick={onMarkPosted}
          className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-1.5 text-sm font-semibold leading-tight sm:min-h-[36px] ${
            isMarkedPosted
              ? 'border-[var(--status-ready-border)] bg-[var(--status-ready-bg)] text-[var(--status-ready-fg)]'
              : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface-hover)]'
          }`}
        >
          {isMarkedPosted ? (
            <>
              <Check size={16} /> Sudah Ditandai Posting
            </>
          ) : (
            'Tandai Sudah Posting'
          )}
        </button>
      </div>
    </section>
  );
}

interface ArsipViewProps {
  ideas: IdeaRecord[];
  results: ResultRecord[];
  avgScore: number;
  onSaveResult: (item: {
    link: string;
    likes: number;
    comments: number;
    note: string;
  }) => Promise<void>;
}

export function ArsipView({
  ideas,
  results,
  avgScore,
  onSaveResult,
}: ArsipViewProps) {
  const [link, setLink] = useState('');
  const [likes, setLikes] = useState('');
  const [comments, setComments] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const draftCount = ideas.filter(
    (m) => m.status === 'Draft' || m.status === 'Siap Posting'
  ).length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!link.trim() || saving) return;
    setSaving(true);
    try {
      await onSaveResult({
        link: link.trim(),
        likes: Number(likes) || 0,
        comments: Number(comments) || 0,
        note: note.trim(),
      });
      setLink('');
      setLikes('');
      setComments('');
      setNote('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="noria-card p-4 lg:p-5">
        <h2 className="font-display text-[15px] font-semibold text-[var(--ink)]">
          Arsip &amp; Hasil
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[
            { n: ideas.length, l: 'Total Ide' },
            { n: draftCount, l: 'Draft Jadi' },
            { n: results.length, l: 'Sudah Posting' },
            { n: avgScore, l: 'Rata-rata Skor' },
          ].map((stat) => (
            <div
              key={stat.l}
              className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3"
            >
              <p className="font-display text-2xl font-semibold text-[var(--ink)]">
                {stat.n}
              </p>
              <p className="mono mt-0.5 text-[11px] text-[var(--muted)]">
                {stat.l}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3.5"
        >
          <h3 className="text-sm font-semibold text-[var(--ink)]">
            Catat hasil posting
          </h3>
          <label className="mt-2.5 block text-xs font-semibold text-[var(--ink)]">
            Link Posting
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://www.facebook.com/..."
              className="mt-1 h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] sm:h-10"
            />
          </label>

          <div className="mt-2.5 grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-[var(--ink)]">
              Jumlah Like
              <input
                type="number"
                min={0}
                value={likes}
                onChange={(e) => setLikes(e.target.value)}
                placeholder="0"
                className="mono mt-1 h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] sm:h-10"
              />
            </label>
            <label className="text-xs font-semibold text-[var(--ink)]">
              Jumlah Komen
              <input
                type="number"
                min={0}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="0"
                className="mono mt-1 h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] sm:h-10"
              />
            </label>
          </div>

          <label className="mt-2.5 block text-xs font-semibold text-[var(--ink)]">
            Catatan evaluasi
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Apa yang bekerja? Apa yang bisa diperbaiki?"
              className="mt-1 min-h-[76px] w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </label>

          <button
            type="submit"
            disabled={saving || !link.trim()}
            className="mt-3 min-h-[40px] w-full rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold leading-tight text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-55 sm:min-h-[36px]"
          >
            {saving ? 'Menyimpan…' : 'Simpan Hasil'}
          </button>
        </form>
      </div>

      <div className="noria-card p-4 lg:p-5">
        <h3 className="font-display text-[15px] font-semibold text-[var(--ink)]">
          Daftar arsip
        </h3>
        <div className="mt-3 space-y-3">
          {results.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4"
            >
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="mono break-all text-xs font-semibold text-[var(--accent)] underline [overflow-wrap:anywhere]"
              >
                {item.link}
              </a>
              <div className="mono mt-2.5 flex flex-wrap gap-2 text-[11px]">
                <span className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[var(--ink)]">
                  Like: {item.likes}
                </span>
                <span className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[var(--ink)]">
                  Komen: {item.comments}
                </span>
              </div>
              {item.note && (
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
                  {item.note}
                </p>
              )}
            </article>
          ))}
          {results.length === 0 && (
            <p className="py-4 text-center text-xs text-[var(--muted)]">
              Belum ada arsip hasil posting.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
