import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { eq } from "drizzle-orm";


/**
 * Step 2 — Process the payment through the gateway.
 * In production this would call the MTN / Orange / CamerPay / Stripe / bank
 * API. Here we simulate a successful authorization and return a gateway
 * reference, advancing the transaction to "completed".
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const transactionId = Number(body.transactionId);

    const txn = (await db.select().from(transactions).where(eq(transactions.id, transactionId)))[0];
    if (!txn) {
      return NextResponse.json({ ok: false, error: "Transaction not found" }, { status: 404 });
    }
    if (txn.status !== "pending") {
      return NextResponse.json(
        { ok: false, error: `Transaction is already ${txn.status}` },
        { status: 400 },
      );
    }

    // Simulate gateway authorization — produce a gateway-side reference
    const gatewayRef = `GW-${txn.provider}-${Date.now().toString(36).toUpperCase()}`;

    await db
      .update(transactions)
      .set({ status: "completed", gatewayRef, completedAt: new Date() })
      .where(eq(transactions.id, transactionId));

    return NextResponse.json({
      ok: true,
      transactionId,
      reference: txn.reference,
      gatewayRef,
      status: "completed",
      message: "Payment authorized by gateway — awaiting auto-validation",
    });
  } catch (err) {
    console.error("process payment error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to process payment" },
      { status: 500 },
    );
  }
}
