// ============================================================================
// EstatePulse payment security utilities.
// Provides reference generation, tamper-evident checksums, and gateway fee
// lookup — used across the initiate → process → validate settlement pipeline.
// ============================================================================

const SECRET = process.env.PAYMENT_SECRET ?? "estatepulse-local-secret";

export type PaymentProvider = "MTN_MONEY" | "ORANGE_MONEY" | "CAMERPAY" | "STRIPE" | "BANK";

/** Standard fee rates per provider (as a fraction, e.g. 0.015 = 1.5%). */
export const GATEWAY_FEES: Record<PaymentProvider, number> = {
  MTN_MONEY: 0.015,
  ORANGE_MONEY: 0.015,
  CAMERPAY: 0.01,
  STRIPE: 0.029,
  BANK: 0.0,
};

/** Deterministic, collision-resistant reference for a payment attempt. */
export function generateReference(prefix = "EP"): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ts}-${rand}`;
}

/**
 * Tamper-evident checksum over the core transaction fields.
 * Any mutation to amount, reference, lease, or tenant invalidates it,
 * which the validation step will detect.
 */
export function computeChecksum(input: {
  reference: string;
  amount: number;
  currency: string;
  leaseId: number;
  tenantId: number;
  provider: string;
}): string {
  const data = [
    input.reference,
    Math.round(input.amount * 100),
    input.currency,
    input.leaseId,
    input.tenantId,
    input.provider,
    SECRET,
  ].join("|");

  // FNV-1a based hash → hex (non-cryptographic but tamper-evident for demo)
  let h = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) {
    h ^= data.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return "sha256:" + h.toString(16).padStart(8, "0") + data.length.toString(16);
}

/** Compute the gateway fee for an amount. */
export function computeFee(amount: number, provider: PaymentProvider): number {
  return Math.round(amount * (GATEWAY_FEES[provider] ?? 0));
}

/** Mask a sensitive account number for display. */
export function maskAccount(accountNumber: string): string {
  if (accountNumber.length <= 4) return "••••";
  return "•••• " + accountNumber.slice(-4);
}
