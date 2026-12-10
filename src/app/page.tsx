"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  cekKelulusanPG,
  INITIAL_MATERI_SKD,
  KONFIG_JALUR,
} from "@/lib/cpns-data";
import { CPNS_QUOTES } from "@/lib/quotes";
import { JalurFormasi, ScheduleEvent, TryoutRecord } from "@/types/cpns";
import {
  Award,
  BookOpenCheck,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  RefreshCw,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const QUOTE_STORAGE_KEY = "cpns_last_quote_idx";
const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const HARI_SINGKAT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export default function DashboardPage() {
  const supabase = createClient();

  const [fullName, setFullName] = useState("Pejuang CPNS");
  const [jalur, setJalur] = useState<JalurFormasi>("umum");
  const [records, setRecords] = useState<TryoutRecord[]>([]);
  const [pahamCount, setPahamCount] = useState(0);
  const [allEvents, setAllEvents] = useState<ScheduleEvent[]>([]);
  const [examDate, setExamDate] = useState("");
  const [todayStr, setTodayStr] = useState("");
  const [calMonth, setCalMonth] = useState<Date | null>(null);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  const pickNextQuote = useCallback(() => {
    if (CPNS_QUOTES.length <= 1) return;
    let lastIdx = -1;
    try {
      const saved = sessionStorage.getItem(QUOTE_STORAGE_KEY);
      if (saved !== null) lastIdx = Number(saved);
    } catch {
      // ignore
    }
    let nextIdx = Math.floor(Math.random() * CPNS_QUOTES.length);
    if (nextIdx === lastIdx) nextIdx = (nextIdx + 1) % CPNS_QUOTES.length;
    try {
      sessionStorage.setItem(QUOTE_STORAGE_KEY, String(nextIdx));
    } catch {
      // ignore
    }
    setQuoteIdx(nextIdx);
  }, []);

  useEffect(() => {
    const now = new Date();
    const today = toDateStr(now);
    setTodayStr(today);
    setCalMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    pickNextQuote();

    const savedExam = localStorage.getItem("cpns_exam_date");
    if (savedExam) setExamDate(savedExam);

    const loadDashboard = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const [profileRes, tryoutRes, materiRes, scheduleRes] = await Promise.all(
        [
          supabase
            .from("profiles")
            .select("full_name, jalur_formasi")
            .eq("id", user.id)
            .single(),
          supabase
            .from("tryout_records")
            .select("id, nama, tanggal, twk, tiu, tkp")
            .eq("user_id", user.id)
            .order("tanggal", { ascending: true })
            .order("created_at", { ascending: true }),
          supabase
            .from("materi_progress")
            .select("materi_id, status")
            .eq("user_id", user.id)
            .eq("status", "paham"),
          supabase
            .from("schedule_events")
            .select("id, judul, tanggal, jam, kategori, selesai")
            .eq("user_id", user.id)
            .order("tanggal", { ascending: true })
            .order("jam", { ascending: true }),
        ],
      );

      if (profileRes.data) {
        if (profileRes.data.full_name) setFullName(profileRes.data.full_name);
        const jf = profileRes.data.jalur_formasi as JalurFormasi;
        if (["umum", "cumlaude", "disabilitas", "papua"].includes(jf)) {
          setJalur(jf);
        }
      }

      setRecords(tryoutRes.data || []);
      setPahamCount(materiRes.data?.length || 0);
      setAllEvents((scheduleRes.data as ScheduleEvent[]) || []);
      setLoading(false);
    };

    loadDashboard();
  }, [supabase, pickNextQuote]);

  const handleExamDateChange = (val: string) => {
    setExamDate(val);
    localStorage.setItem("cpns_exam_date", val);
  };

  const konfigJalur = KONFIG_JALUR[jalur];
  const totalMateriSkd = INITIAL_MATERI_SKD.length;
  const materiPct = Math.round((pahamCount / totalMateriSkd) * 100);
  const quote = CPNS_QUOTES[quoteIdx] ?? CPNS_QUOTES[0];

  const countdownDays = useMemo(() => {
    if (!examDate || !todayStr) return null;
    const target = new Date(`${examDate}T00:00:00`);
    const now = new Date(`${todayStr}T00:00:00`);
    return Math.ceil(
      (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
  }, [examDate, todayStr]);

  const stats = useMemo(() => {
    if (records.length === 0) {
      return {
        latestTotal: 0,
        latestTwk: 0,
        latestTiu: 0,
        latestTkp: 0,
        latestPass: null as boolean | null,
        avgTotal: 0,
        diffFromNab: 0,
      };
    }
    const totals = records.map((r) => r.twk + r.tiu + r.tkp);
    const latest = records[records.length - 1];
    const latestEval = cekKelulusanPG(
      latest.twk,
      latest.tiu,
      latest.tkp,
      jalur,
    );
    const avgTotal = Math.round(
      totals.reduce((a, b) => a + b, 0) / totals.length,
    );

    return {
      latestTotal: latestEval.total,
      latestTwk: latest.twk,
      latestTiu: latest.tiu,
      latestTkp: latest.tkp,
      latestPass: latestEval.lulus,
      avgTotal,
      diffFromNab: latestEval.total - konfigJalur.minTotal,
    };
  }, [records, jalur, konfigJalur.minTotal]);

  // Data untuk Grafik Utama (Total SKD vs Garis Target NAB seperti kurva ganda Edu-Center)
  const performanceChartData = useMemo(() => {
    if (records.length === 0) {
      return [
        { name: "TO 1", skor: 0, target: konfigJalur.minTotal },
        { name: "TO 2", skor: 0, target: konfigJalur.minTotal },
      ];
    }
    return records.map((r) => ({
      name: r.nama,
      skor: r.twk + r.tiu + r.tkp,
      target: konfigJalur.minTotal,
    }));
  }, [records, konfigJalur.minTotal]);

  // Data untuk Grafik Subtes Bawah (TWK, TIU, TKP)
  const subtestChartData = useMemo(() => {
    return records.map((r) => ({
      name: r.nama,
      TWK: r.twk,
      TIU: r.tiu,
      TKP: r.tkp,
    }));
  }, [records]);

  // Upcoming events (mulai dari hari ini ke depan)
  const upcomingEvents = useMemo(() => {
    if (!todayStr) return [];
    return allEvents
      .filter((ev) => ev.tanggal >= todayStr && !ev.selesai)
      .slice(0, 3);
  }, [allEvents, todayStr]);

  // Mini Kalender Bulanan di Bawah
  const miniCalCells = useMemo(() => {
    if (!calMonth) return [];
    const y = calMonth.getFullYear();
    const m = calMonth.getMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7; // Senin = 0
    const daysInMonth = new Date(y, m + 1, 0).getDate();

    const cells: { dateStr: string; day: number; inMonth: boolean }[] = [];
    for (let i = offset - 1; i >= 0; i--) {
      const d = new Date(y, m, -i);
      cells.push({ dateStr: toDateStr(d), day: d.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: toDateStr(new Date(y, m, d)),
        day: d,
        inMonth: true,
      });
    }
    return cells;
  }, [calMonth]);

  const eventDateSet = useMemo(
    () => new Set(allEvents.map((e) => e.tanggal)),
    [allEvents],
  );

  return (
    <div className="space-y-6">
      {/* HEADER ATAS: Judul + Pemilih Periode Countdown + Tombol CTA Ungu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hai{" "}
            <span className="font-bold text-[#6C5DD3] dark:text-indigo-400">
              {fullName}
            </span>
            , selamat datang di CPNS-Center 2026!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Pill Countdown ala "Change Periode" di Edu-Center */}
          <div className="flex items-center gap-2 bg-white dark:bg-[#141829] px-3.5 py-2 rounded-2xl shadow-xs border border-slate-100 dark:border-white/5 text-xs">
            <CalendarIcon className="w-4 h-4 text-[#6C5DD3]" />
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              {countdownDays !== null
                ? countdownDays >= 0
                  ? `H-${countdownDays} Ujian:`
                  : "Lewat:"
                : "Tgl Tes:"}
            </span>
            <input
              type="date"
              value={examDate}
              onChange={(e) => handleExamDateChange(e.target.value)}
              className="bg-transparent font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
            />
          </div>

          <Link
            href="/tryout"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold shadow-[0_8px_20px_-4px_rgba(108,93,211,0.5)] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Input Tryout</span>
          </Link>
        </div>
      </div>

      {/* BARIS 1: 2x2 KPI STAT CARDS (Kiri) + HERO QUOTES ILLUSTRATION CARD (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Kiri: 2x2 KPI Cards */}
        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          {/* KPI 1 */}
          <div className="edu-card p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-2xl md:text-[26px] font-extrabold text-slate-900 dark:text-white leading-none">
                {loading ? "..." : records.length > 0 ? stats.latestTotal : "—"}
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
                Skor SKD Terakhir
              </p>
              <p
                className={`text-[11px] font-bold mt-1 ${
                  stats.diffFromNab >= 0 ? "text-emerald-500" : "text-rose-500"
                }`}
              >
                {records.length === 0
                  ? `Target NAB ${konfigJalur.minTotal}`
                  : stats.diffFromNab >= 0
                    ? `+${stats.diffFromNab} di atas NAB`
                    : `${stats.diffFromNab} dari NAB`}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
          </div>

          {/* KPI 2 */}
          <div className="edu-card p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-2xl md:text-[26px] font-extrabold text-slate-900 dark:text-white leading-none">
                {loading ? "..." : records.length > 0 ? stats.avgTotal : "—"}
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
                Rata-Rata Tryout
              </p>
              <p className="text-[11px] font-bold text-sky-500 mt-1">
                {records.length}x simulasi CAT
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          {/* KPI 3 */}
          <div className="edu-card p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-2xl md:text-[26px] font-extrabold text-slate-900 dark:text-white leading-none">
                {loading ? "..." : `${materiPct}%`}
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
                Materi SKD Paham
              </p>
              <p className="text-[11px] font-bold text-amber-500 mt-1">
                {pahamCount}/{totalMateriSkd} kisi-kisi 2026
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-6 h-6" />
            </div>
          </div>

          {/* KPI 4 */}
          <div className="edu-card p-5 flex items-center justify-between gap-3">
            <div>
              <p
                className={`text-xl md:text-2xl font-extrabold leading-none ${
                  stats.latestPass === true
                    ? "text-emerald-500"
                    : stats.latestPass === false
                      ? "text-rose-500"
                      : "text-slate-400"
                }`}
              >
                {loading
                  ? "..."
                  : stats.latestPass === null
                    ? "BELUM TO"
                    : stats.latestPass
                      ? "LOLOS PG"
                      : "BELUM PG"}
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
                Status Ambang Batas
              </p>
              <p className="text-[11px] font-bold text-[#6C5DD3] dark:text-indigo-400 mt-1">
                {konfigJalur.label}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Kanan: Hero Banner Card ("Increase your Knowledge" -> Quotes Motivasi + Ilustrasi) */}
        <div className="lg:col-span-6 edu-card p-6 flex flex-col sm:flex-row items-center justify-between gap-5 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-indigo-500/10 blur-2xl" />

          <div className="space-y-3 z-10 flex-1">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-300 text-[11px] font-bold">
              Booster Pejuang NIP 2026
            </span>
            <h2 className="text-base md:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
              &ldquo;{quote.text}&rdquo;
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              — {quote.author}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <Link
                href="/materi"
                className="px-4 py-2.5 rounded-xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold shadow-[0_8px_18px_-4px_rgba(108,93,211,0.5)] transition-all"
              >
                OK! Gas Belajar
              </Link>
              <button
                type="button"
                onClick={pickNextQuote}
                className="px-3 py-2.5 rounded-xl bg-[#F4F5FC] dark:bg-[#1C2136] hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-600 dark:text-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Quote Lain</span>
              </button>
            </div>
          </div>

          {/* Ilustrasi Vektor Buku, Target & Toga ala Edu-Center */}
          <div className="w-36 h-36 sm:w-40 sm:h-40 shrink-0 flex items-center justify-center z-10">
            <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md">
              <circle
                cx="105"
                cy="105"
                r="72"
                fill="#EEF0FF"
                className="dark:opacity-15"
              />
              <circle cx="45" cy="52" r="8" fill="#FBBF24" />
              <circle cx="168" cy="60" r="6" fill="#34D399" />
              <circle cx="160" cy="152" r="9" fill="#F472B6" />
              {/* Tumpukan Buku */}
              <rect
                x="48"
                y="132"
                width="104"
                height="20"
                rx="6"
                fill="#6C5DD3"
              />
              <rect
                x="54"
                y="137"
                width="92"
                height="10"
                rx="3"
                fill="#F8FAFC"
              />
              <rect
                x="56"
                y="112"
                width="92"
                height="20"
                rx="6"
                fill="#2DD4BF"
              />
              <rect
                x="62"
                y="117"
                width="80"
                height="10"
                rx="3"
                fill="#F8FAFC"
              />
              <rect
                x="64"
                y="92"
                width="80"
                height="20"
                rx="6"
                fill="#FB7185"
              />
              <rect
                x="70"
                y="97"
                width="68"
                height="10"
                rx="3"
                fill="#F8FAFC"
              />
              {/* Topi Toga di Atas Buku */}
              <polygon points="104,46 148,64 104,82 60,64" fill="#312E81" />
              <path
                d="M80,72 L80,88 C80,93 128,93 128,88 L128,72"
                fill="#4338CA"
              />
              <line
                x1="142"
                y1="66"
                x2="142"
                y2="90"
                stroke="#FBBF24"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx="142" cy="92" r="4.5" fill="#FBBF24" />
            </svg>
          </div>
        </div>
      </div>

      {/* BARIS 2: GRAFIK KURVA PERFORMA SKD (8 Kolom) + UPCOMING EVENTS (4 Kolom) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Grafik Performa SKD ala "School Performance" */}
        <div className="lg:col-span-8 edu-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Performa Skor SKD
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Perbandingan tren Total Skor Tryout vs Ambang Batas (
                {konfigJalur.minTotal})
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <span className="w-3 h-3 rounded-full bg-[#6C5DD3]" />
                Total SKD
              </span>
              <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                <span className="w-3 h-3 rounded-full bg-[#2DD4BF]" />
                Batas NAB
              </span>
            </div>
          </div>

          {records.length === 0 ? (
            <div className="h-64 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 flex flex-col items-center justify-center text-center p-4">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Grafik menunggu data tryout pertamamu
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Klik tombol &ldquo;Input Tryout&rdquo; di kanan atas untuk
                melihat kurva progresmu.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={performanceChartData}
                  margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="eduPurpleGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#6C5DD3"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#6C5DD3"
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="eduMintGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#2DD4BF"
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="95%"
                        stopColor="#2DD4BF"
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.2}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                  />
                  <YAxis
                    domain={[0, 550]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "16px",
                      border: "none",
                      boxShadow: "0 10px 30px rgba(108,93,211,0.18)",
                      backgroundColor: "#1e1b4b",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="target"
                    name="Batas NAB"
                    stroke="#2DD4BF"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#eduMintGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="skor"
                    name="Total SKD"
                    stroke="#6C5DD3"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#eduPurpleGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Kanan: Upcoming Events ala Edu-Center (Kotak Tanggal di Kiri + Tombol +New Events) */}
        <div className="lg:col-span-4 edu-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Agenda Terdekat
              </h2>
              <Link
                href="/jadwal"
                className="text-xs font-bold text-[#6C5DD3] dark:text-indigo-400 hover:underline"
              >
                Lihat Semua
              </Link>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 p-6 text-center">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Belum ada agenda aktif
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Jadwalkan sesi belajar atau tryout berikutnya.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {upcomingEvents.map((ev, idx) => {
                  const [yy, mm, dd] = ev.tanggal.split("-").map(Number);
                  const dObj = new Date(yy, mm - 1, dd);
                  const dayName = HARI_SINGKAT[dObj.getDay()];
                  const badgeColors = [
                    "bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-300",
                    "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
                    "bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300",
                  ];

                  return (
                    <div
                      key={ev.id}
                      className="flex items-center gap-3.5 pb-3 border-b border-slate-100 dark:border-white/5 last:border-none last:pb-0"
                    >
                      <div
                        className={`w-12 h-13 rounded-2xl flex flex-col items-center justify-center shrink-0 ${
                          badgeColors[idx % badgeColors.length]
                        }`}
                      >
                        <span className="text-base font-extrabold leading-none">
                          {dd}
                        </span>
                        <span className="text-[10px] font-bold mt-0.5">
                          {dayName}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {ev.judul}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 capitalize">
                          Pukul {ev.jam} • {ev.kategori}
                        </p>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            href="/jadwal"
            className="mt-5 w-full py-3 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold text-center shadow-[0_8px_20px_-4px_rgba(108,93,211,0.45)] transition-all block"
          >
            + Tambah Agenda Baru
          </Link>
        </div>
      </div>

      {/* BARIS 3: MINI EVENT CALENDAR (5 Kolom) + RINCIAN SKOR SUBTES SKD (7 Kolom) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Mini Kalender ala "School Event Calendar" */}
        <div className="lg:col-span-5 edu-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Kalender Belajar
              </h2>
              <p className="text-[11px] text-slate-400">
                {calMonth
                  ? `${NAMA_BULAN[calMonth.getMonth()]} ${calMonth.getFullYear()}`
                  : "..."}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  calMonth &&
                  setCalMonth(
                    new Date(
                      calMonth.getFullYear(),
                      calMonth.getMonth() - 1,
                      1,
                    ),
                  )
                }
                className="p-1.5 rounded-xl bg-[#F4F5FC] dark:bg-[#1C2136] hover:bg-indigo-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  calMonth &&
                  setCalMonth(
                    new Date(
                      calMonth.getFullYear(),
                      calMonth.getMonth() + 1,
                      1,
                    ),
                  )
                }
                className="p-1.5 rounded-xl bg-[#F4F5FC] dark:bg-[#1C2136] hover:bg-indigo-50 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400 mb-2">
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => (
              <div key={h} className="py-1">
                {h}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1.5 text-center">
            {miniCalCells.map((c) => {
              const isToday = c.dateStr === todayStr;
              const hasEv = eventDateSet.has(c.dateStr);
              return (
                <Link
                  key={c.dateStr}
                  href="/jadwal"
                  className="flex flex-col items-center justify-center py-1 rounded-xl hover:bg-[#F4F5FC] dark:hover:bg-[#1C2136] transition-colors"
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                      isToday
                        ? "bg-[#6C5DD3] text-white shadow-sm"
                        : c.inMonth
                          ? "text-slate-700 dark:text-slate-200"
                          : "text-slate-300 dark:text-slate-600"
                    }`}
                  >
                    {c.day}
                  </span>
                  <span
                    className={`w-3.5 h-1 rounded-full mt-0.5 ${
                      hasEv ? "bg-emerald-400" : "bg-transparent"
                    }`}
                  />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Rincian Subtes SKD ala "School Finance" di Edu-Center */}
        <div className="lg:col-span-7 edu-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Komposisi Subtes Terakhir
                </h2>
                <p className="text-[11px] text-slate-400">
                  Perbandingan TWK (NAB 65), TIU (NAB {konfigJalur.minTiu}), dan
                  TKP (NAB 156)
                </p>
              </div>
              <Link
                href="/tryout"
                className="text-xs font-bold text-[#6C5DD3] dark:text-indigo-400 hover:underline"
              >
                Analitik Penuh →
              </Link>
            </div>

            {/* 3 Indikator Bulat Warna-Warni */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/70">
                <div className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  {stats.latestTwk >= 65 ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-semibold">
                    TWK
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {records.length > 0 ? stats.latestTwk : "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/70">
                <div className="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                  {stats.latestTiu >= konfigJalur.minTiu ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-semibold">
                    TIU
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {records.length > 0 ? stats.latestTiu : "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/70">
                <div className="w-9 h-9 rounded-full bg-[#6C5DD3] text-white flex items-center justify-center shrink-0">
                  {stats.latestTkp >= 156 ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 font-semibold">
                    TKP
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {records.length > 0 ? stats.latestTkp : "—"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Kurva Bergelombang Subtes */}
          {subtestChartData.length === 0 ? (
            <div className="h-40 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/50 flex items-center justify-center text-xs text-slate-400">
              Belum ada data subtes TWK / TIU / TKP
            </div>
          ) : (
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={subtestChartData}
                  margin={{ top: 5, right: 10, left: -24, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.18}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                  />
                  <YAxis
                    domain={[0, 225]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      border: "none",
                      backgroundColor: "#1e1b4b",
                      color: "#fff",
                      fontSize: "11px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="TWK"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="TIU"
                    stroke="#F59E0B"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="TKP"
                    stroke="#6C5DD3"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
