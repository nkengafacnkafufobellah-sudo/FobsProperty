import { NextResponse } from "next/server";
import { db } from "@/db";
import { properties, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orgId = Number(body.orgId ?? 1);

    const created = await db
      .insert(properties)
      .values({
        orgId,
        name: String(body.name),
        address: String(body.address ?? "—"),
        city: String(body.city ?? "—"),
        country: String(body.country ?? "—"),
        type: String(body.type ?? "residential"),
        yearBuilt: Number(body.yearBuilt ?? new Date().getFullYear()),
        imageUrl: String(body.imageUrl ?? "/images/bonanjo.jpg"),
        price: String(Number(body.price ?? 0)),
      })
      .returning();

    await db.insert(auditLogs).values({
      orgId,
      actorName: "Amina Ngo Bassa",
      action: "Added property",
      entity: `Property #${created[0].id}`,
      details: `${body.name} · ${body.price} ${body.currency ?? "XAF"}`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data, property: created[0] });
  } catch (err) {
    console.error("create property error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to create property" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    const patch: Record<string, unknown> = {};
    if (body.name !== undefined) patch.name = String(body.name);
    if (body.address !== undefined) patch.address = String(body.address);
    if (body.city !== undefined) patch.city = String(body.city);
    if (body.country !== undefined) patch.country = String(body.country);
    if (body.type !== undefined) patch.type = String(body.type);
    if (body.yearBuilt !== undefined) patch.yearBuilt = Number(body.yearBuilt);
    if (body.imageUrl !== undefined) patch.imageUrl = String(body.imageUrl);
    if (body.price !== undefined) patch.price = String(Number(body.price));

    await db.update(properties).set(patch).where(eq(properties.id, id));

    const prop = (await db.select().from(properties).where(eq(properties.id, id)))[0];
    if (prop) {
      await db.insert(auditLogs).values({
        orgId: prop.orgId,
        actorName: "Amina Ngo Bassa",
        action: "Updated property",
        entity: `Property #${id}`,
        details: `${body.name ?? prop.name} updated`,
      });
    }

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("update property error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to update property" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);

    const prop = (await db.select().from(properties).where(eq(properties.id, id)))[0];
    if (prop) {
      await db.delete(properties).where(eq(properties.id, id));
      await db.insert(auditLogs).values({
        orgId: prop.orgId,
        actorName: "Amina Ngo Bassa",
        action: "Removed property",
        entity: `Property #${id}`,
        details: `${prop.name} removed from portfolio`,
      });
    }

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("delete property error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to delete property" },
      { status: 500 },
    );
  }
}
