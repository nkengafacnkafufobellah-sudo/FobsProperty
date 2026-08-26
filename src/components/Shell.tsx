"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import {
  Landmark,
  LogOut,
  Bell,
  Search,
  Building2,
  DoorOpen,
  User,
  CalendarClock,
  Wrench,
  FileSignature,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "@/context/AppContext";
import { Avatar } from "@/components/ui";
import { daysUntil, unitLabel } from "@/lib/selectors";
import type { Notification } from "@/lib/notifications";
import { buildNotifications, NOTIFICATION_ICONS, NOTIFICATION_COLORS } from "@/lib/notifications";

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
}

export function Shell({
  nav,
  active,
  onNavigate,
  children,
  badge,
}: {
  nav: NavItem[];
  active: string;
  onNavigate: (id: string) => void;
  children: ReactNode;
  badge?: string;
}) {
  const { data, currentUser, currentOrg, logout } = useApp();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Notifications
  const [notifOpen, setNotifOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  const notifications = useMemo(
    () => (data && currentOrg ? buildNotifications(data, currentOrg.id) : []),
    [data, currentOrg],
  );

  useEffect(() => {
    // Load read notifications from localStorage
    try {
      const stored = localStorage.getItem("estatepulse-read-notifs");
      if (stored) setReadIds(JSON.parse(stored));
    } catch {
      /* ignore */
    }
  }, []);

  const persistRead = (ids: string[]) => {
    try {
      localStorage.setItem("estatepulse-read-notifs", JSON.stringify(ids));
    } catch {
      /* ignore */
    }
  };

  const markRead = (id: string) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      persistRead(next);
      return next;
    });
  };
  const markAllRead = () => {
    const all = notifications.map((n) => n.id);
    setReadIds(all);
    persistRead(all);
  };
  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  // Close notifications on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = useMemo(() => {
    if (!data || !currentOrg || !query.trim()) return [];
    const q = query.trim().toLowerCase();
    const matchedProps = data.properties
      .filter((p) => p.orgId === currentOrg.id)
      .filter((p) => p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q))
      .slice(0, 3)
      .map((p) => ({ type: "property" as const, id: p.id, label: p.name, sub: `${p.city}, ${p.country}` }));
    const matchedUnits = data.units
      .filter((u) => u.orgId === currentOrg.id)
      .filter((u) => u.unitNumber.toLowerCase().includes(q))
      .slice(0, 3)
      .map((u) => ({ type: "unit" as const, id: u.id, label: u.unitNumber, sub: u.layout }));
    const matchedTenants = data.users
      .filter((u) => u.orgId === currentOrg.id && u.role === "tenant")
      .filter((u) => u.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((u) => ({ type: "tenant" as const, id: u.id, label: u.name, sub: u.email }));
    return [...matchedProps, ...matchedUnits, ...matchedTenants];
  }, [data, currentOrg, query]);

  const iconFor = (type: string) => {
    if (type === "property") return <Building2 className="h-4 w-4 text-teal-500" />;
    if (type === "unit") return <DoorOpen className="h-4 w-4 text-indigo-500" />;
    return <User className="h-4 w-4 text-amber-500" />;
  };

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-slate-900 text-slate-300">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">EstatePulse</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Property Mgmt</p>
          </div>
        </div>

        <div className="mx-5 mb-4 rounded-xl bg-white/5 p-3">
          <p className="truncate text-xs font-medium text-white">{currentOrg?.name}</p>
          <p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-500">
            {currentOrg?.country} · {currentOrg?.currency}
          </p>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {nav.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active === item.id
                  ? "bg-teal-500/15 text-teal-300"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className={active === item.id ? "text-teal-300" : "text-slate-500"}>
                {item.icon}
              </span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === badge && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  •
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="ml-64 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-3 backdrop-blur">
          <div className="relative hidden md:block" ref={searchRef}>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              placeholder="Search properties, units, tenants…"
              className="w-72 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-teal-500 focus:bg-white"
            />
            {focused && query.trim() && (
              <div className="absolute left-0 top-full z-40 mt-2 w-96 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                {results.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-slate-400">No results for "{query}"</p>
                ) : (
                  <div className="max-h-80 overflow-auto py-1">
                    {results.map((r) => (
                      <button
                        key={`${r.type}-${r.id}`}
                        onClick={() => {
                          if (currentUser?.role === "landlord" && r.type !== "tenant") onNavigate("portfolio");
                          if (currentUser?.role === "landlord" && r.type === "tenant") onNavigate("leases");
                          setQuery("");
                          setFocused(false);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                          {iconFor(r.type)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-900">{r.label}</span>
                          <span className="block truncate text-xs text-slate-500">{r.sub}</span>
                        </span>
                        <span className="ml-auto shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-500">
                          {r.type}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-1 items-center justify-end gap-3">
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <p className="text-sm font-semibold text-slate-900">Notifications</p>
                    <button onClick={markAllRead} className="text-xs text-teal-600 hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-96 overflow-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-slate-400">You're all caught up 🎉</p>
                    ) : (
                      notifications.map((n) => {
                        const Icon = NOTIFICATION_ICONS[n.type];
                        const unread = !readIds.includes(n.id);
                        return (
                          <button
                            key={n.id}
                            onClick={() => markRead(n.id)}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${unread ? "bg-teal-50/40" : ""}`}
                          >
                            <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${NOTIFICATION_COLORS[n.type]}`}>
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-slate-900">{n.title}</span>
                              <span className="block truncate text-xs text-slate-500">{n.description}</span>
                              <span className="mt-0.5 block text-[10px] text-slate-400">{n.time}</span>
                            </span>
                            {unread && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-500" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 rounded-xl py-1 pl-1 pr-3">
              <Avatar name={currentUser?.name ?? "?"} color={currentUser?.avatarColor ?? "#0ea5e9"} size={34} />
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-900">{currentUser?.name}</p>
                <p className="text-[11px] capitalize text-slate-500">{currentUser?.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
