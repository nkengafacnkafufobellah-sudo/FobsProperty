"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ImageIcon } from "lucide-react";
import confetti from "canvas-confetti";
import { useApp } from "@/context/AppContext";
import { useToast } from "@/context/ToastContext";
import { Modal, Button, Field, inputClass } from "@/components/ui";
import { formatMoney } from "@/types";
import type { Property } from "@/types";

const IMAGES = [
  "/images/bonanjo.jpg",
  "/images/palmiers.jpg",
  "/images/akwa.jpg",
  "/images/montfebe.jpg",
];

const TYPES = ["residential", "commercial", "mixed"];

export function PropertyModal({
  open,
  onClose,
  property,
}: {
  open: boolean;
  onClose: () => void;
  property: Property | null;
}) {
  const { currentOrg, createProperty, updateProperty } = useApp();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [type, setType] = useState("residential");
  const [yearBuilt, setYearBuilt] = useState<number>(new Date().getFullYear());
  const [price, setPrice] = useState<number>(0);
  const [imageUrl, setImageUrl] = useState(IMAGES[0]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setDone(false);
      if (property) {
        setName(property.name);
        setAddress(property.address);
        setCity(property.city);
        setCountry(property.country);
        setType(property.type);
        setYearBuilt(property.yearBuilt);
        setPrice(property.price);
        setImageUrl(property.imageUrl);
      } else {
        setName("");
        setAddress("");
        setCity("");
        setCountry(currentOrg?.country ?? "");
        setType("residential");
        setYearBuilt(new Date().getFullYear());
        setPrice(0);
        setImageUrl(IMAGES[0]);
      }
    }
  }, [open, property, currentOrg]);

  if (!currentOrg) return null;
  const cur = currentOrg.currency;
  const isEdit = !!property;

  const submit = async () => {
    if (!name.trim()) return;
    const payload = { name, address, city, country, type, yearBuilt, price, imageUrl };
    const ok = isEdit ? await updateProperty(property!.id, payload) : await createProperty(payload);
    if (ok) {
      setDone(true);
      toast(isEdit ? "Property updated successfully" : "Property added to portfolio", "success");
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      setTimeout(onClose, 800);
    } else {
      toast("Failed to save property", "error");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? "Edit Property" : "Add Property"} wide>
      {done ? (
        <div className="flex flex-col items-center py-10 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-500" />
          <h4 className="mt-4 text-lg font-semibold text-slate-900">
            {isEdit ? "Property updated" : "Property added"}
          </h4>
          <p className="mt-1 text-sm text-slate-500">{name} · {formatMoney(price, cur)}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Property name *">
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="e.g. Résidence Kotto" />
            </Field>
            <Field label="Type">
              <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Address">
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} placeholder="Street address" />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City">
              <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} placeholder="City" />
            </Field>
            <Field label="Country">
              <input value={country} onChange={(e) => setCountry(e.target.value)} className={inputClass} placeholder="Country" />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Year built">
              <input type="number" value={yearBuilt} onChange={(e) => setYearBuilt(Number(e.target.value))} className={inputClass} />
            </Field>
            <Field label={`Price / month (${cur})`}>
              <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className={inputClass} placeholder="Monthly price" />
            </Field>
          </div>

          <Field label="Image">
            <div className="grid grid-cols-4 gap-2">
              {IMAGES.map((img) => (
                <button
                  key={img}
                  onClick={() => setImageUrl(img)}
                  className={`relative overflow-hidden rounded-lg border-2 transition ${imageUrl === img ? "border-teal-500 ring-2 ring-teal-500/20" : "border-transparent"}`}
                >
                  <img src={img} alt="property" className="h-16 w-full object-cover" />
                  {imageUrl === img && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-teal-600 text-white">
                      <ImageIcon className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </Field>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={submit} disabled={!name.trim()}>
              {isEdit ? "Save changes" : "Add property"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
