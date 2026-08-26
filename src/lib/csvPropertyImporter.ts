// ============================================================================
// RFC 4180 compliant CSV parser + property/unit import mapping engine.
// Handles quoted cells, embedded commas, escaped quotes, header aliasing,
// layout normalization, and regional currency cleanup (XAF / USD / EUR).
// ============================================================================

export interface ImportRow {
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

export interface ParseResult {
  rows: ImportRow[];
  errors: string[];
  warnings: string[];
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((f) => f.trim() !== "")) rows.push(row);
  }
  return rows;
}

// Header aliases → canonical keys
const ALIASES: Record<string, string> = {
  property: "propertyName",
  propertyname: "propertyName",
  building: "propertyName",
  buildingname: "propertyName",
  property_name: "propertyName",
  estate: "propertyName",
  address: "address",
  city: "city",
  country: "country",
  type: "type",
  propertytype: "type",
  property_type: "type",
  layout: "layout",
  unittype: "layout",
  unit_type: "layout",
  bedrooms: "layout",
  unit: "unitNumber",
  unitnumber: "unitNumber",
  unit_number: "unitNumber",
  apartment: "unitNumber",
  flat: "unitNumber",
  floor: "floor",
  level: "floor",
  sqm: "sqm",
  area: "sqm",
  size: "sqm",
  surface: "sqm",
  rent: "monthlyRent",
  monthlyrent: "monthlyRent",
  monthly_rent: "monthlyRent",
  price: "monthlyRent",
  currency: "currency",
};

const LAYOUT_MAP: Record<string, string> = {
  "1": "1BDR",
  "1bdr": "1BDR",
  "1br": "1BDR",
  "1bedroom": "1BDR",
  "2": "2BDR",
  "2bdr": "2BDR",
  "2br": "2BDR",
  "2bedroom": "2BDR",
  "3": "3BDR",
  "3bdr": "3BDR",
  "3br": "3BDR",
  "3bedroom": "3BDR",
  studio: "STUDIO",
  penthouse: "PENTHOUSE",
  office: "OFFICE",
  commercial: "OFFICE",
};

function normalizeLayout(raw: string): string | null {
  const key = raw.trim().toLowerCase();
  if (LAYOUT_MAP[key]) return LAYOUT_MAP[key];
  // fallback: try to match "2 bedroom"
  const match = key.match(/(\d+)\s*(bedroom|bdr|br|chambre)/);
  if (match) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 3) return `${n}BDR`;
  }
  return null;
}

function cleanCurrency(raw: string): string {
  const k = raw.trim().toUpperCase();
  if (k.includes("XAF") || k.includes("FCFA") || k.includes("CFA") || k.includes("XOF")) return "XAF";
  if (k.includes("USD") || k.includes("$") || k.includes("DOLLAR")) return "USD";
  if (k.includes("EUR") || k.includes("€") || k.includes("EURO")) return "EUR";
  return "XAF";
}

function cleanNumber(raw: string): number {
  const cleaned = raw.replace(/[^\d.\-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function importCsv(text: string, defaultCountry = "Cameroon"): ParseResult {
  const grid = parseCsv(text);
  const errors: string[] = [];
  const warnings: string[] = [];
  const rows: ImportRow[] = [];

  if (grid.length < 2) {
    return { rows, errors: ["File is empty or has no data rows."], warnings };
  }

  const header = grid[0].map((h) => h.trim().toLowerCase());
  const colIndex: Record<string, number> = {};
  header.forEach((h, i) => {
    if (ALIASES[h]) colIndex[ALIASES[h]] = i;
  });

  const required = ["propertyName", "layout", "monthlyRent"];
  const missing = required.filter((r) => colIndex[r] === undefined);
  if (missing.length > 0) {
    return {
      rows,
      errors: [`Missing required columns: ${missing.join(", ")}. Please use the provided template.`],
      warnings,
    };
  }

  for (let i = 1; i < grid.length; i++) {
    const line = grid[i];
    const get = (key: string) => (colIndex[key] !== undefined ? (line[colIndex[key]] ?? "").trim() : "");

    const propertyName = get("propertyName");
    const layoutRaw = get("layout");
    const layout = normalizeLayout(layoutRaw);
    const rentRaw = get("monthlyRent");
    const monthlyRent = cleanNumber(rentRaw);

    if (!propertyName) {
      errors.push(`Row ${i + 1}: missing property name — skipped.`);
      continue;
    }
    if (!layout) {
      warnings.push(`Row ${i + 1}: unrecognised layout "${layoutRaw}" — defaulted to STUDIO.`);
    }
    if (monthlyRent <= 0) {
      errors.push(`Row ${i + 1}: invalid rent "${rentRaw}" — skipped.`);
      continue;
    }

    rows.push({
      propertyName,
      address: get("address") || "—",
      city: get("city") || "Douala",
      country: get("country") || defaultCountry,
      type: get("type") || "residential",
      layout: layout ?? "STUDIO",
      unitNumber: get("unitNumber") || `U-${i}`,
      floor: cleanNumber(get("floor")) || 1,
      sqm: cleanNumber(get("sqm")),
      monthlyRent,
      currency: cleanCurrency(get("currency")),
    });
  }

  return { rows, errors, warnings };
}

export const TEMPLATE_CSV = `property,address,city,country,type,unit,layout,floor,sqm,rent,currency
Residence Bonanjo,12 Rue Joffre,Douala,Cameroon,residential,B-101,2BDR,1,80,"380,000",XAF
Residence Bonanjo,12 Rue Joffre,Douala,Cameroon,residential,B-102,3BDR,2,120,"520,000",XAF
Les Palmiers,Avenue de l'Indépendance,Douala,Cameroon,residential,P-301,STUDIO,3,38,"160,000",XAF
Akwa Business Center,Bd de la Liberté,Douala,Cameroon,commercial,A-501,OFFICE,5,130,"850,000",XAF
Mont Fébé Villas,Mont Fébé,Yaoundé,Cameroon,residential,M-07,PENTHOUSE,2,200,"900,000",XAF`;

export function downloadTemplate() {
  const blob = new Blob([TEMPLATE_CSV], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "estatepulse-import-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}
