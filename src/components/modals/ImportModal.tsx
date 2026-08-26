"use client";

import { useRef, useState } from "react";
import { Upload, FileDown, FileSpreadsheet, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { useApp } from "@/context/AppContext";
import { Modal, Button, Badge } from "@/components/ui";
import { importCsv, downloadTemplate, type ImportRow } from "@/lib/csvPropertyImporter";
import { formatMoney } from "@/types";

export function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { currentOrg, importRows } = useApp();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<{ created?: number; properties?: number }>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const res = importCsv(String(reader.result ?? ""));
      setRows(res.rows);
      setErrors(res.errors);
      setWarnings(res.warnings);
    };
    reader.readAsText(file);
  };

  const loadDemo = () => {
    const res = importCsv(`property,address,city,country,type,unit,layout,floor,sqm,rent,currency
Résidence Kotto,Quartier Kotto,Douala,Cameroon,residential,K-101,2BDR,1,82,"400,000",XAF
Résidence Kotto,Quartier Kotto,Douala,Cameroon,residential,K-102,STUDIO,1,38,"165,000",XAF
Résidence Kotto,Quartier Kotto,Douala,Cameroon,residential,K-201,3BDR,2,125,"540,000",XAF
Bonapriso Heights,Bonapriso,Douala,Cameroon,residential,BH-01,PENTHOUSE,3,200,"920,000",XAF
Bonapriso Heights,Bonapriso,Douala,Cameroon,commercial,BH-S1,OFFICE,1,95,"610,000",XAF`);
    setRows(res.rows);
    setErrors(res.errors);
    setWarnings(res.warnings);
    setFileName("demo-portfolio.csv");
  };

  const grossPotential = rows.reduce((s, r) => s + r.monthlyRent, 0);
  const propCount = new Set(rows.map((r) => r.propertyName)).size;

  const confirm = async () => {
    const res = await importRows(rows);
    if (res.ok) {
      setDone(true);
      setResult(res);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
  };

  const reset = () => {
    setDone(false);
    setRows([]);
    setErrors([]);
    setWarnings([]);
    setFileName("");
    onClose();
  };

  return (
    <Modal open={open} onClose={reset} title="Bulk Property & Unit CSV Import" wide>
      {done ? (
        <div className="flex flex-col items-center py-12 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-500" />
          <h4 className="mt-4 text-lg font-semibold text-slate-900">Import complete</h4>
          <p className="mt-1 text-sm text-slate-500">
            {result.created} units across {result.properties} properties ingested into your portfolio.
          </p>
          <Button className="mt-5" onClick={reset}>Done</Button>
        </div>
      ) : rows.length === 0 ? (
        <div className="space-y-4">
          <div
            onClick={() => fileRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 py-12 text-center transition hover:border-teal-400 hover:bg-teal-50/40"
          >
            <Upload className="h-10 w-10 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-700">Drop your CSV here or click to browse</p>
            <p className="mt-1 text-xs text-slate-500">RFC 4180 compliant · quoted cells & header aliases supported</p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </div>
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" onClick={downloadTemplate}>
              <FileDown className="h-4 w-4" /> Download template
            </Button>
            <Button variant="outline" onClick={loadDemo}>
              <Sparkles className="h-4 w-4" /> Load demo data
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="h-5 w-5 text-teal-600" />
            <span className="text-sm font-medium text-slate-900">{fileName}</span>
            <button onClick={() => { setRows([]); setFileName(""); }} className="text-xs text-slate-500 hover:underline">
              Change file
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-teal-50 p-4">
              <p className="text-xs text-teal-700">Projected gross rent</p>
              <p className="mt-1 text-xl font-semibold text-teal-800">
                {formatMoney(grossPotential, currentOrg?.currency ?? "XAF")}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-600">Properties</p>
              <p className="mt-1 text-xl font-semibold text-slate-800">{propCount}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-600">Units</p>
              <p className="mt-1 text-xl font-semibold text-slate-800">{rows.length}</p>
            </div>
          </div>

          {errors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
              {errors.map((e, i) => (
                <p key={i} className="flex items-center gap-2 text-xs text-rose-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> {e}
                </p>
              ))}
            </div>
          )}
          {warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              {warnings.slice(0, 5).map((w, i) => (
                <p key={i} className="flex items-center gap-2 text-xs text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> {w}
                </p>
              ))}
            </div>
          )}

          <div className="max-h-64 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-3 py-2">Property</th>
                  <th className="px-3 py-2">Unit</th>
                  <th className="px-3 py-2">Layout</th>
                  <th className="px-3 py-2">Floor</th>
                  <th className="px-3 py-2 text-right">Rent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r, i) => (
                  <tr key={i} className="text-slate-700">
                    <td className="px-3 py-2">{r.propertyName}</td>
                    <td className="px-3 py-2">{r.unitNumber}</td>
                    <td className="px-3 py-2">
                      <Badge color="teal">{r.layout}</Badge>
                    </td>
                    <td className="px-3 py-2">{r.floor}</td>
                    <td className="px-3 py-2 text-right font-medium">{formatMoney(r.monthlyRent, r.currency as never)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={reset}>Cancel</Button>
            <Button onClick={confirm} disabled={errors.length > 0 && rows.length === 0}>
              Confirm & import {rows.length} units
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
