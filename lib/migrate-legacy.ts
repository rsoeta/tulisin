import { prisma } from '@/lib/prisma';

/**
 * Memindahkan data lama yang masih ber-userId 'local' atau kosong ke user pertama yang login.
 * Bersifat idempoten: bila data sudah dipindahkan ke user sebelumnya, tidak menimpa data siapa pun.
 */
export async function migrateLegacyDataToUser(userId: string): Promise<void> {
  const cleanUserId = userId.trim();
  if (!cleanUserId) return;

  await prisma.$transaction(async (tx) => {
    await tx.idea.updateMany({
      where: { OR: [{ userId: 'local' }, { userId: '' }] },
      data: { userId: cleanUserId },
    });
    await tx.draft.updateMany({
      where: { OR: [{ userId: 'local' }, { userId: '' }] },
      data: { userId: cleanUserId },
    });
    await tx.result.updateMany({
      where: { OR: [{ userId: 'local' }, { userId: '' }] },
      data: { userId: cleanUserId },
    });
  });
}
