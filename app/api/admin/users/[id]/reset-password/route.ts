import { NextResponse } from "next/server";
import { z } from "zod";
import { hasDatabase, prisma } from "@/lib/db/prisma";
import { adminUsername, isReservedAdminUsername } from "@/lib/server/admin";
import { hashPassword } from "@/lib/server/password";
import { getCurrentUser } from "@/lib/server/session";

// 与注册接口保持一致的密码规则：至少 8 位
const resetPasswordSchema = z.object({
  newPassword: z.string().min(8, "密码至少 8 位")
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!hasDatabase()) {
    return NextResponse.json({ error: "服务器尚未配置数据库，后台暂不可用" }, { status: 503 });
  }

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "请先登录管理员账号" }, { status: 401 });
  }
  if (currentUser.role !== "admin") {
    return NextResponse.json({ error: "只有管理员可以重置用户密码" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "请求内容不正确" }, { status: 400 });
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "新密码不正确" }, { status: 400 });
  }

  const { id } = await params;

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, displayName: true }
  });
  if (!target) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  // 保留管理员账号的密码由服务器环境变量管理，每次登录都会被重写，禁止通过后台重置
  if (isReservedAdminUsername(target.username)) {
    return NextResponse.json(
      {
        error: `「${target.username}」是保留的管理员账号（${adminUsername()}），密码由服务器配置管理，不能在后台重置`
      },
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: target.id },
    data: { passwordHash: hashPassword(parsed.data.newPassword) }
  });

  return NextResponse.json({
    ok: true,
    user: { id: target.id, username: target.username, displayName: target.displayName }
  });
}
