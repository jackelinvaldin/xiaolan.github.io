import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { hasDatabase, prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/server/session";
import { currentStreak, ensureWordProfile, touchStudyDay } from "@/lib/server/words";
import { parseResumeState } from "@/lib/words-resume";

export const dynamic = "force-dynamic";

const itemSchema = z.object({
  wordN: z.number().int().min(1).max(880),
  status: z.enum(["known", "fuzzy", "unknown"]).nullable().optional(),
  favourite: z.boolean().optional()
});

const batchSchema = z.object({
  items: z.array(itemSchema).min(1).max(60)
});

function noDb() {
  return NextResponse.json({ error: "服务器尚未配置数据库" }, { status: 503 });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, progress: [], profile: null });
  }
  if (!hasDatabase()) return noDb();

  const [rows, profile] = await Promise.all([
    prisma.wordProgress.findMany({
      where: { userId: user.id },
      select: { wordN: true, status: true, favourite: true, reviewCount: true, updatedAt: true },
      orderBy: { wordN: "asc" }
    }),
    ensureWordProfile(user.id)
  ]);

  return NextResponse.json({
    user,
    progress: rows,
    profile: {
      barColor: profile.barColor,
      paceMode: profile.paceMode,
      startDate: profile.startDate,
      studyDays: profile.studyDays,
      streak: currentStreak(profile.studyDays),
      // Validated saved study position; malformed stored data reads as no resume.
      resume: parseResumeState(profile.resumeState)
    }
  });
}

/** Write-through save: accepts a small batch of marks so the client can debounce without losing durability. */
export async function POST(request: Request) {
  if (!hasDatabase()) return noDb();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录后再保存背诵进度" }, { status: 401 });
  }

  const parsed = batchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "进度数据不正确" }, { status: 400 });
  }

  let touchedStatus = false;
  await prisma.$transaction(
    parsed.data.items.map((item) => {
      if (item.status !== undefined && item.status !== null) touchedStatus = true;
      return prisma.wordProgress.upsert({
        where: { userId_wordN: { userId: user.id, wordN: item.wordN } },
        create: {
          userId: user.id,
          wordN: item.wordN,
          status: item.status ?? null,
          favourite: item.favourite ?? false,
          reviewCount: item.status ? 1 : 0
        },
        update: {
          ...(item.status !== undefined ? { status: item.status } : {}),
          ...(item.status ? { reviewCount: { increment: 1 } } : {}),
          ...(item.favourite !== undefined ? { favourite: item.favourite } : {})
        }
      });
    })
  );
  if (touchedStatus || parsed.data.items.length) {
    await touchStudyDay(user.id);
  }

  return NextResponse.json({ ok: true, saved: parsed.data.items.length });
}

/** Reset only the caller's own word progress (keeps colour / start date / study days). */
export async function DELETE() {
  if (!hasDatabase()) return noDb();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  await prisma.wordProgress.deleteMany({ where: { userId: user.id } });
  // A full reset also drops the saved study position.
  await prisma.wordProfile.updateMany({
    where: { userId: user.id },
    data: { resumeState: Prisma.DbNull }
  });
  return NextResponse.json({ ok: true });
}
