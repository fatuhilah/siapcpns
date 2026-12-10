"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";
import ScheduleAlarmWatcher from "@/components/ScheduleAlarmWatcher";
import {
  LayoutDashboard,
  ListChecks,
  BookOpenCheck,
  CalendarDays,
  LineChart,
  StickyNote,
  GraduationCap,
  ShieldCheck,
  LogOut,
  Search,
  Bell,
  Sparkles,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/progress", label: "Progress", icon: ListChecks },
  { href: "/materi", label: "Materi SKD/SKB", icon: BookOpenCheck },
  { href: "/jadwal", label: "Kalender", icon: CalendarDays },
  { href: "/tryout", label: "Analitik Tryout", icon: LineChart },
  { href: "/catatan", label: "Catatan & Timer", icon: StickyNote },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const [isAdmin, setIsAdmin] = useState(false);
  const [userName, setUserName] = useState("Pejuang NIP");
  const [jalurLabel, setJalurLabel] = useState("umum");
  const [quickSearch, setQuickSearch] = useState("");

  useEffect(() => {
    if (pathname === "/login") return;

    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("full_name, username, role, jalur_formasi")
        .eq("id", user.id)
        .single();

      if (data) {
        setUserName(data.full_name || data.username || "Pejuang NIP");
        setIsAdmin(data.role === "admin");
        setJalurLabel(data.jalur_formasi || "umum");
      }
    };
    loadProfile();
  }, [pathname, supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const handleSearchJump = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim().toLowerCase();
    if (!q) return;
    if (
      q.includes("twk") ||
      q.includes("tiu") ||
      q.includes("tkp") ||
      q.includes("skb") ||
      q.includes("materi")
    ) {
      router.push("/materi");
    } else if (
      q.includes("jadwal") ||
      q.includes("kalender") ||
      q.includes("alarm")
    ) {
      router.push("/jadwal");
    } else if (
      q.includes("to") ||
      q.includes("tryout") ||
      q.includes("skor") ||
      q.includes("grafik")
    ) {
      router.push("/tryout");
    } else if (
      q.includes("catatan") ||
      q.includes("note") ||
      q.includes("timer")
    ) {
      router.push("/catatan");
    }
    setQuickSearch("");
  };

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F4F5FC] dark:bg-[#0B0E1A] text-slate-800 dark:text-slate-100 flex transition-colors">
      {/* SIDEBAR DESKTOP — Edu-Center Vibrant Purple Gradient */}
      <aside className="hidden md:flex md:w-[264px] md:flex-col md:fixed md:inset-y-0 z-30 p-3.5">
        <div className="flex-1 flex flex-col justify-between rounded-[30px] bg-gradient-to-b from-[#7459D9] via-[#6554D1] to-[#503EC2] text-white shadow-[0_20px_50px_-12px_rgba(95,75,210,0.55)] px-4 py-6 overflow-hidden relative">
          {/* Efek Dekoratif Cahaya Halus */}
          <div className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute bottom-24 -left-10 w-28 h-28 rounded-full bg-fuchsia-400/20 blur-2xl" />

          <div>
            {/* Brand Logo */}
            <div className="flex items-center gap-3 px-2 mb-7">
              <div className="w-10 h-10 rounded-full bg-white text-[#6554D1] flex items-center justify-center shadow-md shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-extrabold text-base tracking-tight leading-none">
                  CPNS-Center
                </h1>
                <p className="text-[11px] text-indigo-100/80 mt-1">
                  Study Dashboard 2026
                </p>
              </div>
            </div>

            {/* Label Menu */}
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-200/80 mb-2.5">
              Main Menu
            </p>

            {/* Navigasi Utama dengan Active White Pill */}
            <nav className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                      active
                        ? "bg-white text-[#6554D1] shadow-[0_10px_25px_-5px_rgba(0,0,0,0.2)]"
                        : "text-indigo-100/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 w-1.5 h-6 rounded-r-full bg-white" />
                    )}
                    <Icon
                      className={`w-4 h-4 ${active ? "text-[#6554D1]" : "text-indigo-200"}`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {isAdmin && (
                <Link
                  href="/admin"
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all mt-2 ${
                    pathname === "/admin"
                      ? "bg-white text-[#6554D1] shadow-[0_10px_25px_-5px_rgba(0,0,0,0.2)]"
                      : "text-amber-200 hover:bg-white/10"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Panel Admin</span>
                </Link>
              )}
            </nav>
          </div>

          {/* Ilustrasi Mini + Kartu User Bawah */}
          <div className="space-y-3 mt-6">
            {/* Ilustrasi Motivasi ala Edu-Center */}
            <div className="rounded-2xl bg-white/10 backdrop-blur-xs p-3.5 border border-white/15 relative overflow-hidden">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-400/90 text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white leading-tight">
                    Target NIP 2026
                  </p>
                  <p className="text-[10px] text-indigo-100/85 mt-0.5">
                    TWK 65 • TIU 80 • TKP 156
                  </p>
                </div>
              </div>
            </div>

            {/* User & Tombol Logout Pill */}
            <div className="pt-2 border-t border-white/15 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-300 to-rose-400 text-slate-900 font-extrabold text-xs flex items-center justify-center shrink-0 ring-2 ring-white/40">
                  {initials || "CP"}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {userName}
                  </p>
                  <p className="text-[10px] text-indigo-200 capitalize">
                    {isAdmin ? "Administrator" : `Jalur ${jalurLabel}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 px-3 rounded-xl bg-white text-[#6554D1] hover:bg-indigo-50 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* AREA KONTEN KANAN */}
      <div className="flex-1 md:pl-[264px] flex flex-col min-h-screen w-full">
        {/* TOP BAR (Desktop & Mobile) */}
        <header className="sticky top-0 z-20 px-4 md:px-8 pt-3.5 pb-2 bg-[#F4F5FC]/85 dark:bg-[#0B0E1A]/85 backdrop-blur-md">
          <div className="max-w-7xl mx-auto edu-card px-4 py-2.5 flex items-center justify-between gap-3">
            {/* Brand Mobile / Search Bar Desktop */}
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <div className="md:hidden w-9 h-9 rounded-2xl bg-gradient-to-br from-[#7459D9] to-[#503EC2] text-white flex items-center justify-center shrink-0 shadow-sm">
                <GraduationCap className="w-4 h-4" />
              </div>

              <form onSubmit={handleSearchJump} className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Cari menu cepat (materi, tryout, jadwal)..."
                  className="w-full pl-9 pr-4 py-2 rounded-full bg-[#F4F5FC] dark:bg-[#1C2136] text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]"
                />
              </form>
            </div>

            {/* Kanan: Quick Icons + ThemeToggle + Profil */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/jadwal"
                className="relative p-2 rounded-xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-600 dark:text-slate-300 hover:text-[#6C5DD3] transition-colors"
                title="Cek Alarm & Jadwal"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#141829]" />
              </Link>

              <ThemeToggle />

              {isAdmin && (
                <Link
                  href="/admin"
                  className="md:hidden p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#6C5DD3] dark:text-indigo-300"
                  title="Panel Admin"
                >
                  <ShieldCheck className="w-4 h-4" />
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="md:hidden p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>

              <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200/80 dark:border-slate-800">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#6C5DD3] to-fuchsia-500 text-white font-bold text-xs flex items-center justify-center">
                  {initials || "CP"}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-slate-900 dark:text-white max-w-28 truncate">
                    {userName}
                  </p>
                  <p className="text-[10px] text-slate-400 capitalize">
                    Jalur {jalurLabel}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* MAIN CONTENT */}
        <main className="flex-1 px-4 md:px-8 pt-4 pb-28 md:pb-10 max-w-7xl w-full mx-auto">
          <ScheduleAlarmWatcher />
          {children}
        </main>
      </div>

      {/* FLOATING BOTTOM NAV KHUSUS HP (6 Kolom Presisi Pas Layar) */}
      <nav className="md:hidden fixed bottom-3 inset-x-2.5 bg-white/95 dark:bg-[#141829]/95 backdrop-blur-md rounded-2xl shadow-[0_12px_32px_rgba(108,93,211,0.22)] border border-indigo-100/60 dark:border-white/10 z-30 p-1.5 grid grid-cols-6 gap-1 items-center">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          const mobileLabel =
            item.href === "/tryout" ? "Tryout" : item.label.split(" ")[0];

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-xl text-[9px] font-bold transition-all min-w-0 ${
                active
                  ? "bg-[#6C5DD3] text-white shadow-sm shadow-[#6C5DD3]/30"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="w-full text-center truncate leading-tight">
                {mobileLabel}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
