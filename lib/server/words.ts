import { prisma } from "@/lib/db/prisma";

export const BAR_COLORS = [
  "#82c7ff",
  "#ff9fe6",
  "#a78bfa",
  "#34d399",
  "#fbbf24",
  "#fb7185",
  "#38bdf8",
  "#f472b6"
] as const;

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Consecutive study days ending today (or yesterday, so a streak is not lost before today's session). */
export function currentStreak(studyDays: string[]) {
  if (!studyDays.length) return 0;
  const set = new Set(studyDays);
  const cursor = new Date();
  if (!set.has(todayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(todayKey(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(todayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export async function ensureWordProfile(userId: string) {
  return prisma.wordProfile.upsert({
    where: { userId },
    update: {},
    create: { userId }
  });
}

export async function touchStudyDay(userId: string) {
  const profile = await ensureWordProfile(userId);
  const today = todayKey();
  if (!profile.studyDays.includes(today)) {
    await prisma.wordProfile.update({
      where: { userId },
      data: { studyDays: { push: today } }
    });
  }
}
