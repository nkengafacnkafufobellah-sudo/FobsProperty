import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = Number(body.userId);
    const code = String(body.code ?? "").trim();

    const rows = await db.select().from(users).where(eq(users.id, userId));
    const user = rows[0];
    if (!user) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    if (user.emailVerified) {
      const data = await getBootstrapData();
      return NextResponse.json({ ok: true, data, verified: true });
    }

    if (!code || code !== user.emailCode) {
      return NextResponse.json({ ok: false, error: "Invalid verification code" }, { status: 400 });
    }

    await db
      .update(users)
      .set({ emailVerified: true, emailCode: null })
      .where(eq(users.id, userId));

    await db.insert(auditLogs).values({
      orgId: user.orgId,
      actorName: user.name,
      action: "Verified email",
      entity: `User #${userId}`,
      details: user.email,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data, verified: true });
  } catch (err) {
    console.error("verify-email error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to verify email" },
      { status: 500 },
    );
  }
}
