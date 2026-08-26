import type { KycStatus, VerificationDocType } from "@/types";

export const DOC_TYPE_LABEL: Record<VerificationDocType, string> = {
  NATIONAL_ID: "National ID Card",
  PROPERTY_TITLE: "Property Title Deed",
  TAX_CERT: "Tax Registration (NIU)",
  BUSINESS_LICENSE: "Business License",
  PROOF_OF_ADDRESS: "Proof of Address",
};

export const DOC_TYPE_DESC: Record<VerificationDocType, string> = {
  NATIONAL_ID: "Government-issued national identity document",
  PROPERTY_TITLE: "Certificate of ownership / titre foncier",
  TAX_CERT: "Taxpayer identification number",
  BUSINESS_LICENSE: "Commercial registration certificate",
  PROOF_OF_ADDRESS: "Utility bill or address verification",
};

export const KYC_META: Record<KycStatus, { label: string; color: string; dot: string }> = {
  verified: { label: "Verified", color: "text-emerald-700 bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  pending: { label: "Pending review", color: "text-amber-700 bg-amber-50 border-amber-200", dot: "bg-amber-500" },
  unverified: { label: "Unverified", color: "text-rose-700 bg-rose-50 border-rose-200", dot: "bg-rose-500" },
};

export const REQUIRED_DOC_TYPES: VerificationDocType[] = [
  "NATIONAL_ID",
  "PROPERTY_TITLE",
  "TAX_CERT",
  "PROOF_OF_ADDRESS",
];
