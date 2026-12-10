"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getGoogleCalendarUrl, playAlarmChime } from "@/lib/calendar-alarm";
import { ScheduleEvent } from "@/types/cpns";
import {
  Bell,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";

type KategoriJadwal = ScheduleEvent["kategori"];

const KATEGORI_STYLE: Record<
  KategoriJadwal,
  { label: string; pill: string; dot: string }
> = {
  materi: {
    label: "Belajar Materi",
    pill: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-l-3 border-emerald-500",
    dot: "bg-emerald-500",
  },
  drill: {
    label: "Drill Soal",
    pill: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-l-3 border-amber-500",
    dot: "bg-amber-500",
  },
  tryout: {
    label: "Tryout Full",
    pill: "bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-300 border-l-3 border-[#6C5DD3]",
    dot: "bg-[#6C5DD3]",
  },
  istirahat: {
    label: "Istirahat",
    pill: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-l-3 border-sky-500",
    dot: "bg-sky-500",
  },
};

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

const HARI_HEADER = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function toDateStr(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function JadwalPage() {
  const supabase = createClient();

  const [todayStr, setTodayStr] = useState("");
  const [viewDate, setViewDate] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [notifPerm, setNotifPerm] = useState<string>("default");

  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterKat, setFilterKat] = useState<KategoriJadwal | "semua">("semua");

  const [form, setForm] = useState({
    judul: "",
    tanggal: "",
    jam: "19:30",
    kategori: "materi" as KategoriJadwal,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const now = new Date();
    const today = toDateStr(now);
    setTodayStr(today);
    setViewDate(now);
    setSelectedDate(today);
    setForm((prev) => ({ ...prev, tanggal: prev.tanggal || today }));

    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPerm(Notification.permission);
    }

    const loadEvents = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const { data } = await supabase
        .from("schedule_events")
        .select("id, judul, tanggal, jam, kategori, selesai")
        .eq("user_id", user.id)
        .order("tanggal", { ascending: true })
        .order("jam", { ascending: true });

      setEvents((data as ScheduleEvent[]) || []);
      setLoading(false);
    };

    loadEvents();
  }, [supabase]);

  const handleEnableNotif = async () => {
    playAlarmChime();

    if (typeof window === "undefined" || !("Notification" in window)) {
      alert(
        "Browser tidak mendukung Notifikasi. Jika pakai iPhone, klik Share → Add to Home Screen dulu.",
      );
      return;
    }

    const perm = await Notification.requestPermission();
    setNotifPerm(perm);

    if (perm !== "granted") {
      alert(
        "Izin notifikasi ditolak. Aktifkan dulu di pengaturan situs browser.",
      );
      return;
    }

    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        alert("Perangkat ini tidak mendukung Service Worker / PushManager.");
        return;
      }

      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        alert("NEXT_PUBLIC_VAPID_PUBLIC_KEY belum terbaca di build Vercel.");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
      }

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        alert(
          `Gagal simpan ke server (${res.status}): ${errData.error || "Unknown error"}`,
        );
        return;
      }

      // Gunakan reg.showNotification agar kompatibel dengan Chrome Android
      await reg.showNotification("Push Notification HP Aktif!", {
        body: "Pengingat jadwal belajar akan tetap masuk meskipun aplikasi ditutup.",
        icon: "/app-icon.png",
      });

      alert("Berhasil! Perangkat HP ini sudah terdaftar di server.");
    } catch (err) {
      alert(`Error push: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    setForm((prev) => ({ ...prev, tanggal: dateStr }));
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !form.judul.trim() || !form.tanggal) return;
    setSaving(true);

    const userTz =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";

    const { data } = await supabase
      .from("schedule_events")
      .insert({
        user_id: userId,
        judul: form.judul.trim(),
        tanggal: form.tanggal,
        jam: form.jam,
        kategori: form.kategori,
        timezone: userTz, // Otomatis terisi Asia/Jakarta, Asia/Makassar, Asia/Jayapura, dst.
        selesai: false,
      })
      .select("id, judul, tanggal, jam, kategori, selesai")
      .single();

    if (data) {
      setEvents((prev) =>
        [...prev, data as ScheduleEvent].sort((a, b) =>
          `${a.tanggal}${a.jam}`.localeCompare(`${b.tanggal}${b.jam}`),
        ),
      );
      setSelectedDate(form.tanggal);
      setForm((prev) => ({ ...prev, judul: "" }));
    }
    setSaving(false);
  };

  const toggleSelesai = async (ev: ScheduleEvent) => {
    const next = !ev.selesai;
    setEvents((prev) =>
      prev.map((i) => (i.id === ev.id ? { ...i, selesai: next } : i)),
    );
    await supabase
      .from("schedule_events")
      .update({ selesai: next })
      .eq("id", ev.id);
  };

  const deleteEvent = async (id: string) => {
    setEvents((prev) => prev.filter((i) => i.id !== id));
    await supabase.from("schedule_events").delete().eq("id", id);
  };

  const calendarDays = useMemo(() => {
    if (!viewDate) return [];
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({
        dateStr: toDateStr(d),
        dayNum: d.getDate(),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const curr = new Date(year, month, d);
      cells.push({ dateStr: toDateStr(curr), dayNum: d, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const last = new Date(
        year,
        month,
        daysInMonth + (cells.length - (startOffset + daysInMonth)) + 1,
      );
      cells.push({
        dateStr: toDateStr(last),
        dayNum: last.getDate(),
        inMonth: false,
      });
    }
    return cells;
  }, [viewDate]);

  const filteredEvents = useMemo(
    () =>
      filterKat === "semua"
        ? events
        : events.filter((e) => e.kategori === filterKat),
    [events, filterKat],
  );

  const eventsByDate = useMemo(() => {
    const map: Record<string, ScheduleEvent[]> = {};
    filteredEvents.forEach((ev) => {
      if (!map[ev.tanggal]) map[ev.tanggal] = [];
      map[ev.tanggal].push(ev);
    });
    return map;
  }, [filteredEvents]);

  const selectedDayEvents = selectedDate
    ? eventsByDate[selectedDate] || []
    : [];

  const softInputClass =
    "w-full px-3.5 py-2.5 text-xs font-semibold rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]";

  return (
    <div className="space-y-6">
      {/* Header Kalender */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-[#6C5DD3]" />
            Jadwal & Kalender Belajar
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Atur blok waktu belajar harian & nyalakan alarm pengingat otomatis
            ke perangkatmu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-white dark:bg-[#141829] p-1.5 rounded-2xl shadow-xs">
            <button
              type="button"
              onClick={() =>
                viewDate &&
                setViewDate(
                  new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1),
                )
              }
              className="p-1.5 rounded-xl hover:bg-[#F4F5FC] dark:hover:bg-[#1C2136] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-extrabold min-w-32 text-center">
              {viewDate
                ? `${NAMA_BULAN[viewDate.getMonth()]} ${viewDate.getFullYear()}`
                : "..."}
            </span>
            <button
              type="button"
              onClick={() =>
                viewDate &&
                setViewDate(
                  new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1),
                )
              }
              className="p-1.5 rounded-xl hover:bg-[#F4F5FC] dark:hover:bg-[#1C2136] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setViewDate(now);
              handleSelectDate(toDateStr(now));
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#141829] text-[#6C5DD3] dark:text-indigo-300 text-xs font-bold shadow-xs hover:bg-indigo-50 cursor-pointer"
          >
            Hari Ini
          </button>

          <button
            type="button"
            onClick={handleEnableNotif}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
              notifPerm === "granted"
                ? "bg-emerald-500 text-white shadow-[0_8px_20px_-4px_rgba(16,185,129,0.45)]"
                : "bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white shadow-[0_8px_20px_-4px_rgba(108,93,211,0.45)]"
            }`}
          >
            {notifPerm === "granted" ? (
              <BellRing className="w-3.5 h-3.5" />
            ) : (
              <Bell className="w-3.5 h-3.5" />
            )}
            <span>
              {notifPerm === "granted"
                ? "Alarm Aktif (Tes Suara)"
                : "Aktifkan Alarm"}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Panel Kiri: Filter Kategori + Form Tambah Jadwal */}
        <div className="lg:col-span-4 space-y-5">
          <div className="edu-card p-5 space-y-2">
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
              Filter Kategori
            </p>
            <button
              type="button"
              onClick={() => setFilterKat("semua")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                filterKat === "semua"
                  ? "bg-[#6C5DD3] text-white shadow-md shadow-[#6C5DD3]/25"
                  : "text-slate-600 dark:text-slate-400 hover:bg-[#F4F5FC] dark:hover:bg-[#1C2136]"
              }`}
            >
              <span>Semua Jadwal</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                {events.length}
              </span>
            </button>

            {(Object.keys(KATEGORI_STYLE) as KategoriJadwal[]).map((kat) => (
              <button
                key={kat}
                type="button"
                onClick={() => setFilterKat(kat)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                  filterKat === kat
                    ? "bg-[#F4F5FC] dark:bg-[#1C2136] text-[#6C5DD3] dark:text-indigo-300"
                    : "text-slate-600 dark:text-slate-400 hover:bg-[#F4F5FC]/70 dark:hover:bg-[#1C2136]/60"
                }`}
              >
                <span
                  className={`w-3 h-3 rounded-full ${KATEGORI_STYLE[kat].dot}`}
                />
                <span>{KATEGORI_STYLE[kat].label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleAddEvent} className="edu-card p-5 space-y-3.5">
            <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Tambah Agenda Belajar
            </h2>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                Agenda / Topik
              </label>
              <input
                type="text"
                required
                value={form.judul}
                onChange={(e) => setForm({ ...form, judul: e.target.value })}
                placeholder="Misal: Drill 30 Soal Penalaran Matriks"
                className={softInputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  Tanggal
                </label>
                <input
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) => {
                    setForm({ ...form, tanggal: e.target.value });
                    setSelectedDate(e.target.value);
                  }}
                  className={softInputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  Jam Alarm
                </label>
                <input
                  type="time"
                  required
                  value={form.jam}
                  onChange={(e) => setForm({ ...form, jam: e.target.value })}
                  className={softInputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                Kategori
              </label>
              <select
                value={form.kategori}
                onChange={(e) =>
                  setForm({
                    ...form,
                    kategori: e.target.value as KategoriJadwal,
                  })
                }
                className={softInputClass}
              >
                <option value="materi">Belajar Materi</option>
                <option value="drill">Drill Soal</option>
                <option value="tryout">Tryout Full</option>
                <option value="istirahat">Istirahat</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving || loading}
              className="w-full py-3 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_8px_20px_-4px_rgba(108,93,211,0.45)] disabled:opacity-60 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? "Menyimpan..." : "Simpan Jadwal"}</span>
            </button>
          </form>
        </div>

        {/* Panel Kanan: Grid Kalender (Desktop) + Agenda Harian */}
        <div className="lg:col-span-8 space-y-5">
          <div className="hidden md:block edu-card overflow-hidden p-2">
            <div className="grid grid-cols-7 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] mb-1.5">
              {HARI_HEADER.map((h) => (
                <div
                  key={h}
                  className="py-2.5 text-center text-xs font-extrabold text-slate-500 dark:text-slate-400"
                >
                  {h}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell) => {
                const dayEvs = eventsByDate[cell.dateStr] || [];
                const isToday = cell.dateStr === todayStr;
                const isSelected = cell.dateStr === selectedDate;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => handleSelectDate(cell.dateStr)}
                    className={`min-h-26 p-2 rounded-2xl text-left flex flex-col justify-between transition-all cursor-pointer ${
                      !cell.inMonth
                        ? "bg-[#F4F5FC]/45 dark:bg-[#1C2136]/25 text-slate-400"
                        : "bg-[#F4F5FC]/80 dark:bg-[#1C2136]/55 hover:bg-indigo-50/70 dark:hover:bg-[#1C2136]"
                    } ${isSelected ? "ring-2 ring-[#6C5DD3] bg-white dark:bg-[#1C2136]" : ""}`}
                  >
                    <span
                      className={`text-xs font-extrabold w-7 h-7 rounded-full flex items-center justify-center ${
                        isToday
                          ? "bg-[#6C5DD3] text-white shadow-sm"
                          : cell.inMonth
                            ? "text-slate-800 dark:text-slate-100"
                            : "text-slate-400 dark:text-slate-600"
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    <div className="space-y-1 mt-1 w-full overflow-hidden">
                      {dayEvs.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold truncate ${
                            KATEGORI_STYLE[ev.kategori].pill
                          } ${ev.selesai ? "opacity-50 line-through" : ""}`}
                        >
                          {ev.jam} {ev.judul}
                        </div>
                      ))}
                      {dayEvs.length > 2 && (
                        <p className="text-[10px] text-[#6C5DD3] dark:text-indigo-300 font-bold pl-1">
                          +{dayEvs.length - 2} lagi
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pemilih Tanggal Cepat Khusus HP */}
          <div className="md:hidden edu-card p-4">
            <label className="block text-xs font-extrabold text-slate-500 dark:text-slate-400 mb-1.5">
              Pilih Tanggal Agenda
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => handleSelectDate(e.target.value)}
              className={softInputClass}
            />
          </div>

          {/* Daftar Detail Agenda Tanggal Terpilih */}
          <div className="edu-card p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                Agenda {selectedDate || "..."}
              </h3>
              <span className="px-3 py-1 rounded-full bg-[#F4F5FC] dark:bg-[#1C2136] text-[11px] font-bold text-[#6C5DD3] dark:text-indigo-300">
                {selectedDayEvents.length} Kegiatan
              </span>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 py-8 text-center">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Belum ada jadwal di tanggal ini.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl ${
                      KATEGORI_STYLE[ev.kategori].pill
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSelesai(ev)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      {ev.selesai ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-extrabold truncate ${ev.selesai ? "line-through opacity-60" : ""}`}
                        >
                          {ev.judul}
                        </p>
                        <p className="text-[11px] font-semibold opacity-80 mt-0.5">
                          Pukul {ev.jam} • {KATEGORI_STYLE[ev.kategori].label}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <a
                        href={getGoogleCalendarUrl(ev)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white/70 dark:bg-black/25 hover:bg-white inline-flex items-center gap-1 transition-colors"
                        title="Simpan ke Google Calendar"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>GCal</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => deleteEvent(ev.id)}
                        className="p-1.5 rounded-xl bg-white/70 dark:bg-black/25 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                        title="Hapus jadwal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
