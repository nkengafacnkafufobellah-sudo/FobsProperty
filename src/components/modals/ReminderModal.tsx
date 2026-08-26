"use client";

import { useState } from "react";
import { BellRing, MessageSquare, Mail, Smartphone, Send, CheckCircle2 } from "lucide-react";
import confetti from "canvas-confetti";
import { Modal, Button, Toggle } from "@/components/ui";

const TRIGGERS = [
  { id: "t-3", label: "3 days before due", desc: "Friendly heads-up" },
  { id: "t0", label: "On due day", desc: "Payment reminder" },
  { id: "t3", label: "3 days overdue", desc: "Overdue notice" },
];

const CHANNELS = [
  { id: "sms", label: "SMS", icon: <MessageSquare className="h-4 w-4" /> },
  { id: "email", label: "Email", icon: <Mail className="h-4 w-4" /> },
  { id: "push", label: "Push", icon: <Smartphone className="h-4 w-4" /> },
];

export function ReminderModal({ open, onClose, count }: { open: boolean; onClose: () => void; count: number }) {
  const [triggers, setTriggers] = useState<Record<string, boolean>>({ "t-3": true, t0: true, t3: true });
  const [channels, setChannels] = useState<Record<string, boolean>>({ sms: true, email: true, push: true });
  const [sent, setSent] = useState(false);

  const handleSend = () => {
    setSent(true);
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
  };

  const close = () => {
    setSent(false);
    onClose();
  };

  return (
    <Modal open={open} onClose={close} title="Automated Payment Reminders">
      {sent ? (
        <div className="flex flex-col items-center py-10 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-500" />
          <h4 className="mt-4 text-lg font-semibold text-slate-900">Reminders dispatched</h4>
          <p className="mt-1 text-sm text-slate-500">
            {count} tenants notified via the selected channels.
          </p>
          <Button className="mt-5" onClick={close}>Done</Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <BellRing className="h-4 w-4 text-teal-600" /> Schedule triggers
            </p>
            <div className="space-y-2">
              {TRIGGERS.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{t.label}</p>
                    <p className="text-xs text-slate-500">{t.desc}</p>
                  </div>
                  <Toggle checked={!!triggers[t.id]} onChange={(v) => setTriggers((s) => ({ ...s, [t.id]: v }))} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Notification channels</p>
            <div className="flex gap-2">
              {CHANNELS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setChannels((s) => ({ ...s, [c.id]: !s[c.id] }))}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                    channels[c.id] ? "border-teal-500 bg-teal-50 text-teal-700" : "border-slate-200 text-slate-500"
                  }`}
                >
                  {c.icon} {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={close}>Cancel</Button>
            <Button onClick={handleSend}>
              <Send className="h-4 w-4" /> Send {count} reminders
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
