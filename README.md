# 🏢 EstatePulse — Modern Property Management SaaS

Enterprise multi-tenant real estate & property management platform built with **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Drizzle ORM + PostgreSQL**, and client-side PDF document generation. Designed for Pan-African and international markets with full support for **XAF (FCFA), USD, EUR**, **OHADA tenancy legal compliance**, and multi-gateway mobile money payments.

---

## ✨ Core Features

| Area | Capabilities |
|------|--------------|
| 🔄 **60-Day Renewal Engine** | Automatic expiration tracking, one-click rate models (0% / +3% / +5% / +8% / custom), auto-populated **OHADA lease extension PDFs** with cryptographic audit hashes, live in-modal preview & download, batch processing |
| 💳 **Secure Multi-Gateway Payments** | MTN Mobile Money, Orange Money, CamerPay, Stripe (cards), Bank transfer — full **initiate → process → auto-validate → settle** lifecycle with tamper-evident checksums, settlement accounts, gateway webhooks, and **QR-stamped PDF receipts** |
| 🛠️ **Maintenance Dispatch** | Visual pipeline (`REPORTED → ASSIGNED → IN_PROGRESS → PENDING_REVIEW → RESOLVED`), vendor assignment, cost & invoice tracking |
| 📊 **Financial Intelligence** | Gross rent potential, NOI, arrears, expense ratios, occupancy, Recharts visualizations, CSV / PDF / batch statement exports |
| 📂 **Document Hub** | Centralized vault with e-signature tracking (`PENDING_SIGNATURE → SIGNED → COUNTERSIGNED`) |
| 📋 **Rent Roll** | Complete tenancy schedule with tenant, rent, last payment & outstanding balances — exportable to CSV & PDF |
| 🔔 **Notifications & Toasts** | Live notification center (renewals, signatures, work orders, payments, KYC) with unread tracking + global toast feedback on all actions |
| 🧾 **Rent Invoices** | Auto-generated PDF rent invoices (factures de loyer) for tenants |
| 📥 **CSV Ingestion** | RFC 4180 parser, header aliasing, layout normalization, currency cleanup, live KPI preview, template + demo data |
| 🔐 **Security & KYC** | Landlord **PIN-verified login**, national ID + property title + tax document verification, superadmin approval loop |
| 🏠 **Landing Page** | Marketing site with menus, featured properties, process flow, payment & portal sections |

## 👥 Four Portals

1. **🏢 Landlord / Asset Manager** — Portfolio (add/edit/delete properties with prices), leases, renewals, payments & gateways, maintenance, finances, documents, verification.
2. **👤 Tenant** — **Sign up (username + verified email) before paying**, submit National ID when signing property documents, lease status, one-click rent payment, maintenance ticketing, e-sign renewals, verified receipts.
3. **🔧 Vendor / Contractor** — Work order assignment, status updates, cost logging, invoice submission.
4. **🛡️ SuperAdmin** — Organization oversight, subscriptions, audit logs, **KYC verification approval**.

---

## 🔑 Default Credentials

> **🔐 All accounts use the same default PIN / password: `1234`**
>
> Landlords are prompted for this PIN on login (two-step verification). All other roles log in directly by selecting their account.

### Primary organization — *Douala Coastal Holdings* (Cameroon · XAF)

| Account | Role | KYC Status |
|---------|------|------------|
| **Amina Ngo Bassa** | Landlord / Asset Manager | ✅ Verified |
| **Jean-Paul Mbarga** | Landlord / Asset Manager | ⏳ Pending review |
| Clarisse Fotso | Tenant | — |
| Samuel Eto'o Ndip | Tenant | — |
| Mireille Tchoupo | Tenant | — |
| Boris Kamdem | Tenant | — |
| Nadine Essomba | Tenant | — |
| Franck Owona | Tenant | — |
| Yvette Mbong | Tenant | — |
| Alain Bekono | Tenant | — |
| Christelle Nana | Tenant | — |
| ElectroPro Services | Vendor (Electrician) | — |
| AquaFix Plumbing | Vendor (Plumber) | — |
| CoolBreeze HVAC | Vendor (HVAC) | — |
| BuildRight Contractors | Vendor (General) | — |
| TimberCraft Joinery | Vendor (Carpenter) | — |
| FreshCoat Painters | Vendor (Painter) | — |
| **Platform Root Admin** | SuperAdmin | ✅ Verified |

### Other organizations

| Organization | Currency | Account | Role |
|--------------|----------|---------|------|
| Lagos Skyline Group (Nigeria) | USD | Chinedu Okafor | Landlord |
| Lagos Skyline Group | USD | Adaeze Obi | Tenant |
| Kigali Hillside Estates (Rwanda) | EUR | Jean Bosco Niyonzima | Landlord |
| Kigali Hillside Estates | EUR | Grace Uwase | Tenant |

### Demo data highlights
- **6 properties** (Douala, Yaoundé, Lagos, Kigali) with monthly prices
- **18 units** across 1BDR → Penthouse → Office layouts
- **14 leases** — several expiring within 60 days to trigger the renewal engine
- **100+ payments** across all gateways
- **10 work orders** across the full maintenance pipeline
- **8 documents** + **7 KYC verification records**

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A running PostgreSQL instance

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure the database (copy & edit as needed)
#    .env already contains: DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
cp .env.example .env   # if needed

# 3. Apply the schema
npx drizzle-kit push

# 4. Seed the database (idempotent — auto-seeds on first app boot too)
npx tsx src/db/seed.ts

# 5. Run in development
npm run dev
```

### Production build

```bash
npm run build
npm run start
```

---

## 🌍 Deployment — Web, Android (APK) & iOS

EstatePulse ships as **one codebase, three targets**: a web app, an Android APK, and an iOS app.

### 1. Web

**Vercel (recommended)**

```bash
# One-click: connect the repo, or use the CLI
npx vercel --prod
```

`vercel.json` is pre-configured. Set these environment variables in the dashboard:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Your hosted Postgres URL (Neon, Supabase, RDS, …) |
| `PAYMENT_SECRET` | A strong random string |

**Docker**

```bash
docker compose up --build
# → http://localhost:3000 (Postgres is spun up alongside)
```

### 2. Android APK

The native shell is generated with [Capacitor](https://capacitorjs.com) and loads the deployed web app (keeping the API + database server-side).

```bash
# 1. Deploy the web app first and copy its URL, then:
CAPACITOR_SERVER_URL=https://your-app.example.com bash scripts/cap-setup.sh

# 2. Build the debug APK (requires Android SDK / Android Studio)
cd android && ./gradlew assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk

# 3. (Optional) release build — set up signing keys first
./gradlew assembleRelease
```

The APK lands at `android/app/build/outputs/apk/…`. Install it on any Android device or distribute via the Play Store (add your signing key and bump `versionCode` in `android/app/build.gradle`).

### 3. iOS

```bash
CAPACITOR_SERVER_URL=https://your-app.example.com bash scripts/cap-setup.sh
npx cap open ios        # opens the project in Xcode (macOS required)
```

In Xcode, set your **Signing & Capabilities** team, pick a simulator/device, and hit **Run**, or archive for the App Store. The generated `ios/` project includes the app icon, splash screens, and the `io.estatepulse.app` bundle ID.

> **How the native shells work** — the APK/iOS app is a native WebView container that opens the deployed web app. This keeps a single codebase with full server features (secure payments, KYC, PDFs, database) working identically across web and mobile, without duplicating business logic.

> **Offline static bundle (optional)** — to embed the client assets instead of loading a remote URL, set `NEXT_PUBLIC_API_BASE_URL` to your hosted API and run `NEXT_STATIC_EXPORT=1 npx next build` to produce an `out/` folder, then `npx cap sync`. The client will call the remote API from within the bundled assets.

---

## 🏗️ Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/signup/        # Tenant registration (username + email code)
│   │   ├── auth/verify-email/  # Email verification
│   │   ├── tenant/national-id/ # Tenant National ID submission
│   │   ├── bootstrap/          # Loads full dataset (auto-seeds)
│   │   ├── gateways/           # Toggle payment gateways
│   │   ├── import/             # Bulk CSV property/unit import
│   │   ├── leases/renew/       # Automated lease renewal
│   │   ├── leases/sign/        # E-signature workflow
│   │   ├── payments/           # Record rent payments
│   │   ├── payments/initiate/  # Secure payment intent + checksum + settlement
│   │   ├── payments/process/   # Gateway authorization
│   │   ├── payments/verify/    # Auto-validation & settlement
│   │   ├── payments/webhook/   # Gateway callback (auto-validate)
│   │   ├── settlement-accounts/# Settlement account CRUD
│   │   ├── properties/         # Add / edit / delete properties
│   │   ├── verification/       # KYC submit + approve/reject
│   │   └── work-orders/        # Create / advance work orders
│   ├── layout.tsx              # Root layout & metadata
│   ├── globals.css             # Tailwind + custom styles
│   └── page.tsx                # Entry → App
├── components/
│   ├── admin/                  # SuperAdmin portal
│   ├── landlord/               # Dashboard, Portfolio, Leases, Payments,
│   │                           # Maintenance, Finances, Documents, Verification
│   ├── modals/                 # Renewal, Payment, WorkOrder, Reminder, Import, Property
│   ├── tenant/                 # Tenant portal
│   ├── vendor/                 # Vendor portal
│   ├── Landing.tsx             # Marketing landing page
│   ├── LoginScreen.tsx         # Persona picker + PIN verification
│   ├── SignupScreen.tsx        # Tenant registration
│   ├── Shell.tsx               # App shell + global search
│   └── ui.tsx                  # Shared UI primitives
├── context/AppContext.tsx      # Central state engine + API mutations
├── db/
│   ├── index.ts                # Drizzle + pg client
│   ├── schema.ts               # 13 tables
│   └── seed.ts                 # Seed data (idempotent)
├── lib/
│   ├── data.ts                 # DB → typed BootstrapData mapping
│   ├── selectors.ts            # Finance metrics, status, helpers
│   ├── notifications.ts        # Notification feed builder
│   ├── rentRoll.ts             # Rent roll report + CSV/PDF export
│   ├── invoicePdfGenerator.ts  # Rent invoice PDF
│   ├── paymentSecurity.ts      # Checksums, fees, references
│   ├── verification.ts         # KYC labels & required docs
│   ├── csvPropertyImporter.ts  # RFC 4180 parser
│   ├── leaseRenewalPdfGenerator.ts  # OHADA extension contract (jsPDF)
│   ├── receiptPdfGenerator.ts       # QR-stamped payment receipts
│   ├── batchPaymentPdfGenerator.ts  # Batch statement PDF
│   └── documentPdfGenerator.ts      # Vault document PDF
└── types/index.ts              # Domain types, enums & helpers
```

---

## 🔐 Security Model

- **Two-step landlord login** — PIN verification before accessing the dashboard.
- **Tenant signup & verification** —
  - Registration requires a **username**, **password** (with a show/hide toggle), plus name, email & phone.
  - **Email verification**: a 6-digit code is sent (displayed on-screen for the demo) and must be entered before the dashboard is accessible.
  - Tenants selecting a property during signup (or e-signing a lease) must **submit their National ID**, which is recorded for platform verification.
- **Show/hide password** — both the landlord PIN login and the tenant signup password field include an eye toggle to reveal/hide the entered value.
- **KYC verification** — landlords must submit & have approved:
  - National ID card
  - Property title deed (*titre foncier*)
  - Tax registration (NIU)
  - Proof of address
- **SuperAdmin approval loop** — each document is verified/rejected by the platform administrator; a landlord is marked `verified` only when all required documents pass.
- **Secure payment lifecycle** — every payment flows through `initiate → process → auto-validate → settle`:
  1. **Initiate** creates a transaction with a tamper-evident checksum and attaches the destination **settlement account**.
  2. **Process** authorizes via the gateway (MTN / Orange / CamerPay / Stripe / Bank) and returns a gateway reference.
  3. **Verify** re-computes the checksum (detects any amount/reference tampering), confirms the gateway reference, marks the transaction `settled`, records the payment, and writes an audit trail.
  4. A **webhook** endpoint allows gateways to push results for automatic validation.
  - Funds are secured and settle directly into configured accounts (MoMo, Orange Money, CamerPay, Stripe, bank) with per-gateway fees tracked.
- **OHADA compliance** — generated contracts reference the OHADA Uniform Act and include cryptographic audit hashes.

---

## 🌍 Currency Support

The platform handles **XAF (FCFA)**, **USD**, and **EUR** throughout — rental amounts, financial metrics, charts, receipts, and lease contracts all format correctly per organization currency.

Built with ❤️ for Pan-African and international real estate.
