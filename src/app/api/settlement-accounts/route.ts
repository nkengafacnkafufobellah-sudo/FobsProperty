import { NextResponse } from "next/server";
import { db } from "@/db";
import { settlementAccounts, auditLogs } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orgId = Number(body.orgId ?? 1);
    const provider = String(body.provider);
    const accountName = String(body.accountName ?? "");
    const accountNumber = String(body.accountNumber ?? "");
    const bankName = String(body.bankName ?? "");
    const currency = String(body.currency ?? "XAF");
    const isDefault = Boolean(body.isDefault ?? false);

    if (!provider || !accountName || !accountNumber) {
      return NextResponse.json(
        { ok: false, error: "Provider, account name and number are required" },
        { status: 400 },
      );
    }

    // If this is the new default, unset any existing default for that provider
    if (isDefault) {
      const existing = await db
        .select()
        .from(settlementAccounts)
        .where(and(eq(settlementAccounts.orgId, orgId), eq(settlementAccounts.provider, provider)));
      for (const a of existing) {
        await db.update(settlementAccounts).set({ isDefault: false }).where(eq(settlementAccounts.id, a.id));
      }
    }

    await db.insert(settlementAccounts).values({
      orgId,
      provider,
      accountName,
      accountNumber,
      bankName,
      currency,
      isDefault,
    });

    await db.insert(auditLogs).values({
      orgId,
      actorName: "Amina Ngo Bassa",
      action: "Added settlement account",
      entity: provider,
      details: `${accountName} · ${bankName}`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("settlement account create error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to add settlement account" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    await db.delete(settlementAccounts).where(eq(settlementAccounts.id, id));
    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("settlement account delete error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to remove settlement account" },
      { status: 500 },
    );
  }
}
