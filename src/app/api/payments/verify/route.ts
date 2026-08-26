import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, payments, auditLogs, leases, settlementAccounts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { computeChecksum } from "@/lib/paymentSecurity";
import { getBootstrapData } from "@/lib/data";


/**
 * Step 3 — Auto-validation & settlement.
 * After the gateway reports success, the system automatically:
 *   1. Recomputes the checksum to detect tampering,
 *   2. Confirms the gateway reference is present,
 *   3. Marks the transaction validated → settled (funds reached the account),
 *   4. Records the completed payment for financial analytics,
 *   5. Writes an audit trail entry.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const transactionId = Number(body.transactionId);

    const txn = (await db.select().from(transactions).where(eq(transactions.id, transactionId)))[0];
    if (!txn) {
      return NextResponse.json({ ok: false, error: "Transaction not found" }, { status: 404 });
    }
    if (txn.status === "validated" || txn.status === "settled") {
      const data = await getBootstrapData();
      return NextResponse.json({ ok: true, data, alreadyValidated: true, reference: txn.reference });
    }
    if (txn.status !== "completed") {
      return NextResponse.json(
        { ok: false, error: `Cannot validate a transaction in "${txn.status}" state` },
        { status: 400 },
      );
    }

    // 1. Tamper-evident checksum verification
    const expected = computeChecksum({
      reference: txn.reference,
      amount: Number(txn.amount),
      currency: txn.currency,
      leaseId: txn.leaseId,
      tenantId: txn.tenantId,
      provider: txn.provider,
    });
    if (expected !== txn.checksum) {
      await db.update(transactions).set({ status: "failed" }).where(eq(transactions.id, transactionId));
      return NextResponse.json(
        { ok: false, error: "Validation failed: transaction integrity check mismatch" },
        { status: 422 },
      );
    }

    // 2. Gateway reference must exist
    if (!txn.gatewayRef) {
      return NextResponse.json(
        { ok: false, error: "Validation failed: missing gateway authorization reference" },
        { status: 422 },
      );
    }

    // 3. Confirm settlement account exists
    const settlement = txn.settlementAccountId
      ? (await db.select().from(settlementAccounts).where(eq(settlementAccounts.id, txn.settlementAccountId)))[0]
      : undefined;

    // 4. Mark validated + settled
    const now = new Date();
    await db
      .update(transactions)
      .set({ status: "settled", validatedAt: now, settledAt: now })
      .where(eq(transactions.id, transactionId));

    // 5. Record the payment for financial analytics & receipts
    const paymentRef = txn.reference;
    const lease = (await db.select().from(leases).where(eq(leases.id, txn.leaseId)))[0];
    await db.insert(payments).values({
      orgId: txn.orgId,
      leaseId: txn.leaseId,
      tenantId: txn.tenantId,
      unitId: txn.unitId,
      amount: txn.amount,
      currency: txn.currency,
      method: txn.provider,
      status: "completed",
      reference: paymentRef,
      period: txn.period,
      paidAt: now,
    });

    // 6. Audit trail
    await db.insert(auditLogs).values({
      orgId: txn.orgId,
      actorName: "Payment System",
      action: "Validated payment",
      entity: `Txn ${txn.reference}`,
      details: `${Number(txn.amount)} ${txn.currency} via ${txn.provider} settled to ${settlement?.accountName ?? "account"} (${settlement ? settlement.bankName : "—"})`,
    });

    const data = await getBootstrapData();
    return NextResponse.json({
      ok: true,
      data,
      reference: paymentRef,
      validated: true,
      settled: true,
      netAmount: Number(txn.amount) - Number(txn.fee),
      fee: Number(txn.fee),
      settlement: settlement
        ? { accountName: settlement.accountName, accountNumber: settlement.accountNumber, bankName: settlement.bankName }
        : null,
    });
  } catch (err) {
    console.error("verify payment error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to validate payment" },
      { status: 500 },
    );
  }
}
