import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { hasDatabase, prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/server/session";
import { ensureWordProfile } from "@/lib/server/words";
import { resumeStateSchema } from "@/lib/words-resume";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  // null explicitly clears the saved position (finished / abandoned / reset).
  resume: resumeStateSchema.nullable()
});

function noDb() {
  return NextResponse.json({ error: "服务器尚未配置数据库" }, { status: 503 });
}

/** Save (or clear, with resume: null) the caller's study-session position. */
export async function PUT(request: Request) {
  if (!hasDatabase()) return noDb();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录后再保存学习位置" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "学习位置数据不正确" }, { status: 400 });
  }
  await ensureWordProfile(user.id);
  await prisma.wordProfile.update({
    where: { userId: user.id },
    data: {
      resumeState:
        parsed.data.resume === null
          ? Prisma.DbNull
          : (parsed.data.resume as Prisma.InputJsonValue)
    }
  });
  return NextResponse.json({ ok: true, cleared: parsed.data.resume === null });
}
