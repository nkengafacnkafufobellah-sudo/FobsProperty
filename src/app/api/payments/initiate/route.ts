import { NextResponse } from "next/server";
import { db } from "@/db";
import { leases, paymentGateways, settlementAccounts, transactions } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import {
  generateReference,
  computeChecksum,
  computeFee,
  type PaymentProvider,
} from "@/lib/paymentSecurity";


/**
 * Step 1 — Initiate a secure payment.
 * Creates a pending transaction with a tamper-evident checksum, verifies the
 * gateway is enabled, and attaches the destination settlement account.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const leaseId = Number(body.leaseId);
    const amount = Number(body.amount);
    const provider = String(body.provider ?? "MTN_MONEY") as PaymentProvider;

    const lease = (await db.select().from(leases).where(eq(leases.id, leaseId)))[0];
    if (!lease) {
      return NextResponse.json({ ok: false, error: "Lease not found" }, { status: 404 });
    }
    if (!amount || amount <= 0) {
      return NextResponse.json({ ok: false, error: "Invalid amount" }, { status: 400 });
    }

    // Ensure the requested gateway is enabled for this org
    const gateway = (
      await db
        .select()
        .from(paymentGateways)
        .where(and(eq(paymentGateways.orgId, lease.orgId), eq(paymentGateways.provider, provider)))
    )[0];
    if (!gateway || !gateway.enabled) {
      return NextResponse.json(
        { ok: false, error: `${provider.replace("_", " ")} is not enabled for this organization` },
        { status: 400 },
      );
    }

    // Select the destination settlement account (default for provider)
    const accounts = await db
      .select()
      .from(settlementAccounts)
      .where(and(eq(settlementAccounts.orgId, lease.orgId), eq(settlementAccounts.provider, provider)));
    const settlement = accounts.find((a) => a.isDefault) ?? accounts[0];
    if (!settlement) {
      return NextResponse.json(
        { ok: false, error: "No settlement account configured for this gateway" },
        { status: 400 },
      );
    }

    const reference = generateReference();
    const fee = computeFee(amount, provider);
    const checksum = computeChecksum({
      reference,
      amount,
      currency: lease.currency,
      leaseId: lease.id,
      tenantId: lease.tenantId,
      provider,
    });

    const created = await db
      .insert(transactions)
      .values({
        orgId: lease.orgId,
        tenantId: lease.tenantId,
        leaseId: lease.id,
        unitId: lease.unitId,
        reference,
        provider,
        amount: String(amount),
        fee: String(fee),
        currency: lease.currency,
        status: "pending",
        checksum,
        settlementAccountId: settlement.id,
        period: body.period ?? new Date().toISOString().slice(0, 7),
      })
      .returning();

    return NextResponse.json({
      ok: true,
      transaction: {
        id: created[0].id,
        reference,
        amount,
        fee,
        netAmount: amount - fee,
        currency: lease.currency,
        provider,
        settlementAccount: {
          id: settlement.id,
          accountName: settlement.accountName,
          accountNumber: settlement.accountNumber,
          bankName: settlement.bankName,
        },
        status: created[0].status,
      },
    });
  } catch (err) {
    console.error("initiate payment error", err);
    return NextResponse.json(
      { ok: false, error: "Failed to initiate payment" },
      { status: 500 },
    );
  }
}
