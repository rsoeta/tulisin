import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { isEmailAllowed } from '@/lib/whitelist';
import {
  ALLOWED_STYLES,
  DraftRecord,
  IdeaRecord,
  ResultRecord,
  SECURITY_HEADERS,
  countWords,
} from '@/lib/types';

const STARTER_IDEA_IDS = new Set(['iqro', 'cerdas', 'senyum', 'reaksi']);

const ideaSaveSchema = z.object({
  entity: z.literal('idea'),
  id: z.string().trim().max(64).optional(),
  title: z.string().trim().min(1, 'Judul ide wajib diisi').max(200, 'Judul ide maksimal 200 karakter'),
  tags: z.array(z.string().trim().max(50)).max(20).optional(),
  status: z.string().trim().max(64).optional(),
  score: z.number().int().min(0).max(100).nullable().optional(),
  badge: z.string().trim().max(100).nullable().optional(),
  tone: z.number().int().min(0).max(100).optional(),
  answers: z
    .object({
      q1: z.string().max(4000).optional(),
      q2: z.string().max(4000).optional(),
      q3: z.string().max(4000).optional(),
    })
    .optional(),
  generatedStyle: z
    .union([z.enum(ALLOWED_STYLES), z.literal('')])
    .nullable()
    .optional(),
});

const draftSaveSchema = z.object({
  entity: z.literal('draft'),
  id: z.string().trim().max(64).optional(),
  ideaId: z.string().trim().max(64).nullable().optional(),
  title: z.string().trim().min(1, 'Judul draft wajib diisi').max(200, 'Judul draft maksimal 200 karakter'),
  content: z.string().max(20000, 'Isi draft maksimal 20.000 karakter'),
  style: z.union([z.enum(ALLOWED_STYLES), z.literal('')]).nullable().optional(),
  wordCount: z.number().int().min(0).optional(),
  scoreData: z.unknown().nullable().optional(),
  repurposeData: z.unknown().nullable().optional(),
});

const resultSaveSchema = z.object({
  entity: z.literal('result'),
  id: z.string().trim().max(64).optional(),
  link: z.string().trim().min(1, 'Link posting wajib diisi').max(1000),
  likes: z.number().int().min(0).optional(),
  comments: z.number().int().min(0).optional(),
  note: z.string().max(5000).optional(),
});

const savePayloadSchema = z.discriminatedUnion('entity', [
  ideaSaveSchema,
  draftSaveSchema,
  resultSaveSchema,
]);

const deleteSchema = z.object({
  id: z.string().trim().min(1, 'ID draft wajib diisi').max(64),
});

function jsonRes(body: Record<string, unknown>, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: SECURITY_HEADERS,
  });
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizeId(rawId: string | undefined, prefix: string): string {
  const clean = (rawId || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
  if (clean) return clean;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function mapIdea(row: {
  id: string;
  title: string;
  tagsJson: string | null;
  status: string;
  score: number | null;
  badge: string | null;
  tone: number;
  answersJson: string | null;
  generatedStyle: string | null;
  createdAt: Date;
  updatedAt: Date;
}): IdeaRecord {
  const answers = safeParseJson<Record<string, string>>(row.answersJson, {});
  return {
    id: row.id,
    title: row.title,
    tags: safeParseJson<string[]>(row.tagsJson, []),
    status: row.status,
    score: row.score,
    badge: row.badge,
    tone: row.tone,
    answers: {
      q1: String(answers.q1 || ''),
      q2: String(answers.q2 || ''),
      q3: String(answers.q3 || ''),
    },
    generatedStyle: row.generatedStyle,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapDraft(row: {
  id: string;
  ideaId: string | null;
  title: string;
  content: string;
  style: string | null;
  wordCount: number;
  scoreJson: string | null;
  repurposeJson: string | null;
  createdAt: Date;
  updatedAt: Date;
}): DraftRecord {
  return {
    id: row.id,
    ideaId: row.ideaId,
    title: row.title,
    content: row.content,
    style: row.style || '',
    wordCount: row.wordCount,
    scoreData: safeParseJson(row.scoreJson, null),
    repurposeData: safeParseJson(row.repurposeJson, null),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapResult(row: {
  id: string;
  link: string;
  likes: number;
  comments: number;
  note: string | null;
  createdAt: Date;
}): ResultRecord {
  return {
    id: row.id,
    link: row.link,
    likes: row.likes,
    comments: row.comments,
    note: row.note || '',
    createdAt: row.createdAt.toISOString(),
  };
}

export async function GET(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonRes({ success: false, data: null, error: 'Belum login' }, 401);
  }
  if (!isEmailAllowed(session?.user?.email)) {
    return jsonRes(
      { success: false, data: null, error: 'Akun tidak diizinkan' },
      403
    );
  }

  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (id) {
      const draft = await prisma.draft.findFirst({
        where: { id, userId },
      });
      if (!draft) {
        return jsonRes({ success: false, data: null, error: 'Draft tidak ditemukan' }, 404);
      }
      return jsonRes({ success: true, data: mapDraft(draft), error: null }, 200);
    }

    const [ideas, drafts, results] = await Promise.all([
      prisma.idea.findMany({
        where: { userId },
        orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.draft.findMany({
        where: { userId },
        orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.result.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }],
      }),
    ]);

    return jsonRes(
      {
        success: true,
        data: {
          ideas: ideas.map(mapIdea),
          drafts: drafts.map(mapDraft),
          results: results.map(mapResult),
        },
        error: null,
      },
      200
    );
  } catch {
    return jsonRes(
      { success: false, data: null, error: 'Gagal memuat data dari MySQL' },
      500
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonRes({ success: false, data: null, error: 'Belum login' }, 401);
  }
  if (!isEmailAllowed(session?.user?.email)) {
    return jsonRes(
      { success: false, data: null, error: 'Akun tidak diizinkan' },
      403
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonRes({ success: false, data: null, error: 'Body JSON tidak valid' }, 400);
  }

  const parsed = savePayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || 'Data penyimpanan tidak valid';
    return jsonRes({ success: false, data: null, error: msg }, 400);
  }

  const input = parsed.data;

  try {
    if (input.entity === 'idea') {
      let id = sanitizeId(input.id, 'idea');
      const existingIdea = await prisma.idea.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (existingIdea && existingIdea.userId !== userId) {
        if (STARTER_IDEA_IDS.has(id)) {
          id = `${id}-${userId.slice(0, 8)}`.slice(0, 64);
        } else {
          return jsonRes({ success: false, data: null, error: 'Akses ditolak' }, 403);
        }
      }

      const tagsJson = JSON.stringify(input.tags || []);
      const answersJson = JSON.stringify({
        q1: input.answers?.q1 || '',
        q2: input.answers?.q2 || '',
        q3: input.answers?.q3 || '',
      });
      const saved = await prisma.idea.upsert({
        where: { id },
        create: {
          id,
          userId,
          title: input.title,
          tagsJson,
          status: input.status || 'Ide',
          score: input.score ?? null,
          badge: input.badge ?? null,
          tone: input.tone ?? 50,
          answersJson,
          generatedStyle: input.generatedStyle || null,
        },
        update: {
          title: input.title,
          tagsJson,
          status: input.status || 'Ide',
          ...(input.score !== undefined ? { score: input.score } : {}),
          ...(input.badge !== undefined ? { badge: input.badge } : {}),
          ...(input.tone !== undefined ? { tone: input.tone } : {}),
          ...(input.answers !== undefined ? { answersJson } : {}),
          ...(input.generatedStyle !== undefined
            ? { generatedStyle: input.generatedStyle || null }
            : {}),
        },
      });
      return jsonRes({ success: true, data: mapIdea(saved), error: null }, 200);
    }

    if (input.entity === 'draft') {
      const id = sanitizeId(input.id, 'draft');
      const existingDraft = await prisma.draft.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (existingDraft && existingDraft.userId !== userId) {
        return jsonRes({ success: false, data: null, error: 'Akses ditolak' }, 403);
      }

      const wordCount = input.wordCount ?? countWords(input.content);
      const scoreJson =
        input.scoreData !== undefined && input.scoreData !== null
          ? JSON.stringify(input.scoreData)
          : undefined;
      const repurposeJson =
        input.repurposeData !== undefined && input.repurposeData !== null
          ? JSON.stringify(input.repurposeData)
          : undefined;

      const saved = await prisma.draft.upsert({
        where: { id },
        create: {
          id,
          userId,
          ideaId: input.ideaId || null,
          title: input.title,
          content: input.content,
          style: input.style || null,
          wordCount,
          scoreJson: scoreJson ?? null,
          repurposeJson: repurposeJson ?? null,
        },
        update: {
          ...(input.ideaId !== undefined ? { ideaId: input.ideaId } : {}),
          title: input.title,
          content: input.content,
          ...(input.style !== undefined ? { style: input.style || null } : {}),
          wordCount,
          ...(scoreJson !== undefined ? { scoreJson } : {}),
          ...(repurposeJson !== undefined ? { repurposeJson } : {}),
        },
      });
      return jsonRes({ success: true, data: mapDraft(saved), error: null }, 200);
    }

    // input.entity === 'result'
    const id = sanitizeId(input.id, 'res');
    const existingResult = await prisma.result.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (existingResult && existingResult.userId !== userId) {
      return jsonRes({ success: false, data: null, error: 'Akses ditolak' }, 403);
    }

    const saved = await prisma.result.upsert({
      where: { id },
      create: {
        id,
        userId,
        link: input.link,
        likes: input.likes ?? 0,
        comments: input.comments ?? 0,
        note: input.note ?? '',
      },
      update: {
        link: input.link,
        likes: input.likes ?? 0,
        comments: input.comments ?? 0,
        note: input.note ?? '',
      },
    });
    return jsonRes({ success: true, data: mapResult(saved), error: null }, 200);
  } catch {
    return jsonRes(
      { success: false, data: null, error: 'Gagal menyimpan data ke MySQL' },
      500
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return jsonRes({ success: false, data: null, error: 'Belum login' }, 401);
  }
  if (!isEmailAllowed(session?.user?.email)) {
    return jsonRes(
      { success: false, data: null, error: 'Akun tidak diizinkan' },
      403
    );
  }

  let id = req.nextUrl.searchParams.get('id')?.trim() || '';
  if (!id) {
    try {
      const body = await req.json();
      const parsed = deleteSchema.safeParse(body);
      if (parsed.success) id = parsed.data.id;
    } catch {
      // handled below
    }
  }

  const checked = deleteSchema.safeParse({ id });
  if (!checked.success) {
    return jsonRes(
      { success: false, data: null, error: 'ID draft wajib diisi' },
      400
    );
  }

  try {
    const deleted = await prisma.draft.deleteMany({
      where: { id: checked.data.id, userId },
    });
    return jsonRes(
      {
        success: true,
        data: { deleted: deleted.count > 0, id: checked.data.id },
        error: null,
      },
      200
    );
  } catch {
    return jsonRes(
      { success: false, data: null, error: 'Gagal menghapus draft dari MySQL' },
      500
    );
  }
}
