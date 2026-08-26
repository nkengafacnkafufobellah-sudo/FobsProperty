import { NextResponse } from "next/server";
import { db } from "@/db";
import { paymentGateways } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getBootstrapData } from "@/lib/data";


export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    const enabled = Boolean(body.enabled);

    await db
      .update(paymentGateways)
      .set({ enabled })
      .where(eq(paymentGateways.id, id));

    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("gateway error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to update gateway" },
      { status: 500 },
    );
  }
}
