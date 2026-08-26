import { NextResponse } from "next/server";
import { getBootstrapData } from "@/lib/data";


export async function GET() {
  try {
    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("bootstrap error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to load data" },
      { status: 500 },
    );
  }
}
