import { NextResponse } from "next/server";
import { db } from "@/db";
import { workOrders, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orgId = Number(body.orgId ?? 1);
    await db.insert(workOrders).values({
      orgId,
      propertyId: Number(body.propertyId),
      unitId: Number(body.unitId),
      tenantId: Number(body.tenantId),
      vendorId: body.vendorId ? Number(body.vendorId) : null,
      title: String(body.title),
      description: String(body.description ?? ""),
      category: String(body.category ?? "GENERAL"),
      priority: String(body.priority ?? "MEDIUM"),
      status: "REPORTED",
      estimatedCost: "0",
      actualCost: "0",
      currency: String(body.currency ?? "XAF"),
      reportedAt: new Date(),
      resolvedAt: null,
    });

    await db.insert(auditLogs).values({
      orgId,
      actorName: "Tenant",
      action: "Submitted work order",
      entity: `Unit #${body.unitId}`,
      details: String(body.title),
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("work order create error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to create work order" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    const patch: Record<string, unknown> = {};
    if (body.status) patch.status = String(body.status);
    if (body.vendorId !== undefined) patch.vendorId = body.vendorId ? Number(body.vendorId) : null;
    if (body.actualCost !== undefined) patch.actualCost = String(Number(body.actualCost));
    if (body.estimatedCost !== undefined) patch.estimatedCost = String(Number(body.estimatedCost));
    if (body.status === "RESOLVED") patch.resolvedAt = new Date();

    await db.update(workOrders).set(patch).where(eq(workOrders.id, id));

    const wo = (await db.select().from(workOrders).where(eq(workOrders.id, id)))[0];
    if (wo) {
      await db.insert(auditLogs).values({
        orgId: wo.orgId,
        actorName: "Vendor",
        action: "Updated work order",
        entity: `WO #${wo.id}`,
        details: `Status → ${patch.status ?? wo.status}`,
      });
    }

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("work order update error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to update work order" },
      { status: 500 },
    );
  }
}
