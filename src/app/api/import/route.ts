import { NextResponse } from "next/server";
import { db } from "@/db";
import { properties, units, auditLogs } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


interface ImportRow {
  propertyName: string;
  address: string;
  city: string;
  country: string;
  type: string;
  layout: string;
  unitNumber: string;
  floor: number;
  sqm: number;
  monthlyRent: number;
  currency: string;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orgId = Number(body.orgId ?? 1);
    const rows: ImportRow[] = body.rows ?? [];

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ ok: false, error: "No rows provided" }, { status: 400 });
    }

    // Group by property name
    const propMap = new Map<string, ImportRow[]>();
    for (const r of rows) {
      const key = r.propertyName.trim();
      if (!propMap.has(key)) propMap.set(key, []);
      propMap.get(key)!.push(r);
    }

    let createdUnits = 0;
    for (const [propName, propRows] of propMap.entries()) {
      const first = propRows[0];
      let existing = await db
        .select()
        .from(properties)
        .where(and(eq(properties.orgId, orgId), eq(properties.name, propName)));
      let propertyId: number;
      if (existing.length > 0) {
        propertyId = existing[0].id;
      } else {
        const created = await db
          .insert(properties)
          .values({
            orgId,
            name: propName,
            address: first.address || "—",
            city: first.city || "—",
            country: first.country || "—",
            type: (first.type || "residential") as string,
            yearBuilt: new Date().getFullYear(),
            imageUrl: "/images/bonanjo.jpg",
          })
          .returning();
        propertyId = created[0].id;
      }

      for (const r of propRows) {
        await db.insert(units).values({
          propertyId,
          orgId,
          unitNumber: r.unitNumber,
          layout: r.layout,
          floor: r.floor || 1,
          sqm: String(r.sqm || 0),
          monthlyRent: String(r.monthlyRent || 0),
          currency: r.currency || "XAF",
          status: "vacant",
          tenantId: null,
        });
        createdUnits++;
      }
    }

    await db.insert(auditLogs).values({
      orgId,
      actorName: "Amina Ngo Bassa",
      action: "Imported units",
      entity: "Properties",
      details: `${createdUnits} units across ${propMap.size} properties via CSV`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data, createdUnits, properties: propMap.size });
  } catch (err) {
    console.error("import error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to import" },
      { status: 500 },
    );
  }
}
