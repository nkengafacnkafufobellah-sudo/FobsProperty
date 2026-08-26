"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  MapPin,
  DoorOpen,
  BedDouble,
  Plus,
  Pencil,
  Trash2,
  Banknote,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useToast } from "@/context/ToastContext";
import { Card, Badge, Button } from "@/components/ui";
import { formatMoney, LAYOUT_LABELS, type Property, type UnitStatus } from "@/types";
import { PropertyModal } from "@/components/modals/PropertyModal";

const STATUS: Record<UnitStatus, { label: string; color: string }> = {
  vacant: { label: "Vacant", color: "slate" },
  occupied: { label: "Taken", color: "emerald" },
  reserved: { label: "Reserved", color: "amber" },
  maintenance: { label: "Maintenance", color: "rose" },
};

type Occupancy = "empty" | "available" | "taken" | "partial";

function occupancyOf(occupied: number, total: number): Occupancy {
  if (total === 0) return "empty";
  if (occupied === 0) return "available";
  if (occupied === total) return "taken";
  return "partial";
}

const OCCUPANCY_BADGE: Record<Occupancy, { label: string; color: string }> = {
  empty: { label: "Empty", color: "slate" },
  available: { label: "Available", color: "sky" },
  taken: { label: "Taken", color: "emerald" },
  partial: { label: "Partially taken", color: "amber" },
};

export function Portfolio() {
  const { data, currentOrg, deleteProperty } = useApp();
  const { toast } = useToast();
  const [selected, setSelected] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Property | null>(null);

  const properties = useMemo(
    () => (data && currentOrg ? data.properties.filter((p) => p.orgId === currentOrg.id) : []),
    [data, currentOrg],
  );

  if (!data || !currentOrg) return null;

  const units = (propId: number | null) =>
    data.units.filter((u) => u.orgId === currentOrg.id && (propId === null || u.propertyId === propId));

  const visibleUnits = units(selected);
  const cur = currentOrg.currency;

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (p: Property) => {
    setEditing(p);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Managed Portfolios</h1>
          <p className="text-sm text-slate-500">
            {properties.length} properties · {data.units.filter((u) => u.orgId === currentOrg.id).length} units
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" /> Add Property
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {properties.map((p) => {
          const pUnits = data.units.filter((u) => u.propertyId === p.id);
          const occupied = pUnits.filter((u) => u.status === "occupied").length;
          const gross = pUnits.reduce((s, u) => s + u.monthlyRent, 0);
          const occ = occupancyOf(occupied, pUnits.length);
          const occBadge = OCCUPANCY_BADGE[occ];
          const price = p.price > 0 ? p.price : gross;
          return (
            <Card key={p.id} className="group overflow-hidden transition hover:shadow-md">
              <div
                className="relative h-32 cursor-pointer"
                onClick={() => setSelected(selected === p.id ? null : p.id)}
              >
                <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 to-transparent" />
                <span className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur ${occBadge.color === "emerald" ? "border-emerald-300 bg-emerald-50 text-emerald-700" : occBadge.color === "amber" ? "border-amber-300 bg-amber-50 text-amber-700" : occBadge.color === "sky" ? "border-sky-300 bg-sky-50 text-sky-700" : "border-white/30 bg-white/80 text-slate-700"}`}>
                  {occBadge.label}
                </span>
                <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-600 shadow hover:bg-white hover:text-teal-600"
                    title="Edit property"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setConfirmDelete(p); }}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-600 shadow hover:bg-white hover:text-rose-600"
                    title="Delete property"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="absolute bottom-2 left-3 right-3">
                  <p className="truncate text-sm font-semibold text-white">{p.name}</p>
                  <p className="flex items-center gap-1 text-[11px] text-slate-200">
                    <MapPin className="h-3 w-3" /> {p.city}, {p.country}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
                <div className="py-2.5">
                  <p className="text-sm font-semibold text-slate-900">{pUnits.length}</p>
                  <p className="text-[10px] text-slate-500">Units</p>
                </div>
                <div className="py-2.5">
                  <p className="text-sm font-semibold text-emerald-600">{occupied}/{pUnits.length}</p>
                  <p className="text-[10px] text-slate-500">Taken</p>
                </div>
                <div className="py-2.5">
                  <p className="text-xs font-semibold text-slate-900">
                    {price >= 1_000_000 ? `${(price / 1_000_000).toFixed(2)}M` : price >= 1_000 ? `${Math.round(price / 1000)}k` : price}
                  </p>
                  <p className="text-[10px] text-slate-500">{cur === "USD" ? "USD" : cur === "EUR" ? "EUR" : "FCFA"}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {properties.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <Building2 className="h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">No properties yet</p>
          <p className="mt-1 text-xs text-slate-500">Add your first property to start managing your portfolio.</p>
          <Button className="mt-4" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Property
          </Button>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <DoorOpen className="h-4 w-4 text-teal-600" /> {selected ? "Units in selected property" : "All units"}
          </h3>
          {selected && (
            <button onClick={() => setSelected(null)} className="text-xs text-teal-600 hover:underline">Clear filter</button>
          )}
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Unit</th>
              <th className="px-5 py-3">Property</th>
              <th className="px-5 py-3">Layout</th>
              <th className="px-5 py-3">Floor</th>
              <th className="px-5 py-3">Tenant</th>
              <th className="px-5 py-3 text-right">Monthly rent</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleUnits.map((u) => {
              const prop = data.properties.find((p) => p.id === u.propertyId);
              const tenant = u.tenantId ? data.users.find((x) => x.id === u.tenantId) : null;
              const s = STATUS[u.status];
              return (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-medium text-slate-900">{u.unitNumber}</td>
                  <td className="px-5 py-3 text-slate-600">{prop?.name}</td>
                  <td className="px-5 py-3">
                    <Badge color="teal">
                      <BedDouble className="h-3 w-3" /> {LAYOUT_LABELS[u.layout]}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{u.floor}</td>
                  <td className="px-5 py-3 text-slate-600">{tenant?.name ?? "—"}</td>
                  <td className="px-5 py-3 text-right font-medium text-slate-900">{formatMoney(u.monthlyRent, cur)}</td>
                  <td className="px-5 py-3">
                    <Badge color={s.color} dot>{s.label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <PropertyModal open={modalOpen} onClose={() => setModalOpen(false)} property={editing} />

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">Delete property?</h3>
                <p className="text-xs text-slate-500">This will permanently remove the property from your portfolio.</p>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              <Banknote className="mr-1 inline h-4 w-4 text-slate-400" />
              {confirmDelete.name} — {formatMoney(confirmDelete.price || data.units.filter((u) => u.propertyId === confirmDelete.id).reduce((s, u) => s + u.monthlyRent, 0), cur)}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button>
              <Button variant="danger" onClick={async () => {
                await deleteProperty(confirmDelete.id);
                if (selected === confirmDelete.id) setSelected(null);
                setConfirmDelete(null);
                toast("Property removed from portfolio", "success");
              }}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
