import { NextResponse } from "next/server";
import { z } from "zod";
import { hasDatabase } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/server/session";
import { BAR_COLORS, ensureWordProfile } from "@/lib/server/words";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  barColor: z.enum(BAR_COLORS).optional(),
  paceMode: z.enum(["fast", "normal"]).optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional()
});

export async function PATCH(request: Request) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: "服务器尚未配置数据库" }, { status: 503 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录后再保存设置" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "设置不正确" }, { status: 400 });
  }
  await ensureWordProfile(user.id);
  const profile = await prisma.wordProfile.update({
    where: { userId: user.id },
    data: {
      ...(parsed.data.barColor ? { barColor: parsed.data.barColor } : {}),
      ...(parsed.data.paceMode ? { paceMode: parsed.data.paceMode } : {}),
      ...(parsed.data.startDate !== undefined ? { startDate: parsed.data.startDate } : {})
    }
  });
  return NextResponse.json({
    ok: true,
    profile: { barColor: profile.barColor, paceMode: profile.paceMode, startDate: profile.startDate, studyDays: profile.studyDays }
  });
}
