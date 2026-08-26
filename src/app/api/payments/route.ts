import { NextResponse } from "next/server";
import { db } from "@/db";
import { payments, leases, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const leaseId = Number(body.leaseId);
    const amount = Number(body.amount);
    const method = String(body.method ?? "MTN_MONEY");

    const leaseRows = await db.select().from(leases).where(eq(leases.id, leaseId));
    const lease = leaseRows[0];
    if (!lease) {
      return NextResponse.json({ ok: false, error: "Lease not found" }, { status: 404 });
    }

    const period = body.period ?? new Date().toISOString().slice(0, 7);
    const reference = `EP-${Date.now().toString().slice(-8)}`;

    await db.insert(payments).values({
      orgId: lease.orgId,
      leaseId: lease.id,
      tenantId: lease.tenantId,
      unitId: lease.unitId,
      amount: String(amount),
      currency: lease.currency,
      method,
      status: "completed",
      reference,
      period,
      paidAt: new Date(),
    });

    await db.insert(auditLogs).values({
      orgId: lease.orgId,
      actorName: "Tenant",
      action: "Paid rent",
      entity: `Unit #${lease.unitId}`,
      details: `${method} · ${amount} ${lease.currency} · ref ${reference}`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data, reference });
  } catch (err) {
    console.error("payment error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to record payment" },
      { status: 500 },
    );
  }
}
