import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, payments, auditLogs, settlementAccounts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { computeChecksum } from "@/lib/paymentSecurity";
import { getBootstrapData } from "@/lib/data";


/**
 * Gateway webhook — MTN / Orange / CamerPay / Stripe call this endpoint to
 * report a payment result. The system verifies the reported reference and
 * auto-validates + settles the transaction when the gateway reports success.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reference = String(body.reference ?? "");
    const gatewayRef = String(body.gatewayRef ?? "");
    const event = String(body.event ?? "payment.successful");

    const txn = (await db.select().from(transactions).where(eq(transactions.reference, reference)))[0];
    if (!txn) {
      return NextResponse.json({ ok: false, error: "Unknown transaction reference" }, { status: 404 });
    }

    if (event === "payment.successful") {
      // Verify integrity
      const expected = computeChecksum({
        reference: txn.reference,
        amount: Number(txn.amount),
        currency: txn.currency,
        leaseId: txn.leaseId,
        tenantId: txn.tenantId,
        provider: txn.provider,
      });
      if (expected !== txn.checksum) {
        await db.update(transactions).set({ status: "failed" }).where(eq(transactions.id, txn.id));
        return NextResponse.json({ ok: false, error: "Integrity check failed" }, { status: 422 });
      }

      const now = new Date();
      await db
        .update(transactions)
        .set({ status: "settled", gatewayRef: gatewayRef || txn.gatewayRef, completedAt: txn.completedAt ?? now, validatedAt: now, settledAt: now })
        .where(eq(transactions.id, txn.id));

      // Record payment (idempotent — only if not already recorded)
      const existing = await db.select().from(payments).where(eq(payments.reference, reference));
      if (existing.length === 0) {
        await db.insert(payments).values({
          orgId: txn.orgId,
          leaseId: txn.leaseId,
          tenantId: txn.tenantId,
          unitId: txn.unitId,
          amount: txn.amount,
          currency: txn.currency,
          method: txn.provider,
          status: "completed",
          reference: txn.reference,
          period: txn.period,
          paidAt: now,
        });
      }

      const settlement = txn.settlementAccountId
        ? (await db.select().from(settlementAccounts).where(eq(settlementAccounts.id, txn.settlementAccountId)))[0]
        : undefined;

      await db.insert(auditLogs).values({
        orgId: txn.orgId,
        actorName: "Gateway Webhook",
        action: "Auto-validated payment",
        entity: `Txn ${txn.reference}`,
        details: `Webhook confirmed settlement to ${settlement?.accountName ?? "account"}`,
      });

      const data = await getBootstrapData();
      return NextResponse.json({ ok: true, data, reference: txn.reference });
    }

    // Failed / declined
    await db.update(transactions).set({ status: "failed" }).where(eq(transactions.id, txn.id));
    const data = await getBootstrapData();
    return NextResponse.json({ ok: true, data, reference: txn.reference, status: "failed" });
  } catch (err) {
    console.error("webhook error", err);
    return NextResponse.json({ ok: false, error: "Webhook processing failed" }, { status: 500 });
  }
}
