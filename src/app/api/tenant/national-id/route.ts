import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, verificationDocs, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


// Submit (or re-submit) a tenant's National ID for verification.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = Number(body.userId);
    const fileName = String(body.fileName ?? "").trim();

    const user = (await db.select().from(users).where(eq(users.id, userId)))[0];
    if (!user) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }
    if (!fileName) {
      return NextResponse.json(
        { ok: false, error: "Please upload your National ID" },
        { status: 400 },
      );
    }

    const existing = await db
      .select()
      .from(verificationDocs)
      .where(eq(verificationDocs.userId, userId));

    const nationalId = existing.find((d) => d.docType === "NATIONAL_ID");
    if (nationalId) {
      await db
        .update(verificationDocs)
        .set({ fileName, status: "pending", verifiedAt: null })
        .where(eq(verificationDocs.id, nationalId.id));
    } else {
      await db.insert(verificationDocs).values({
        orgId: user.orgId,
        userId,
        docType: "NATIONAL_ID",
        status: "pending",
        fileName,
      });
    }

    await db.insert(auditLogs).values({
      orgId: user.orgId,
      actorName: user.name,
      action: "Submitted National ID",
      entity: `User #${userId}`,
      details: fileName,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("national-id error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to submit National ID" },
      { status: 500 },
    );
  }
}
