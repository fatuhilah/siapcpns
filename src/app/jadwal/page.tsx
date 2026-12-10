"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getGoogleCalendarUrl, playAlarmChime } from "@/lib/calendar-alarm";
import { ScheduleEvent } from "@/types/cpns";
import {
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  ExternalLink,
  Plus,
  Trash2,
  X,
} from "lucide-react";

type KategoriJadwal = ScheduleEvent["kategori"];

type ToastState = {
  type: "success" | "error";
  title: string;
  text: string;
};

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
  const toastTimerRef = useRef<number | null>(null);

  const [todayStr, setTodayStr] = useState("");
  const [viewDate, setViewDate] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [notifPerm, setNotifPerm] = useState<string>("default");

  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterKat, setFilterKat] = useState<KategoriJadwal | "semua">("semua");
  const [toast, setToast] = useState<ToastState | null>(null);

  const [form, setForm] = useState({
    judul: "",
    tanggal: "",
    jam: "19:30",
    kategori: "materi" as KategoriJadwal,
  });
  const [saving, setSaving] = useState(false);

  const showToast = useCallback(
    (type: "success" | "error", title: string, text: string) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ type, title, text });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4500);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const syncPushSubscription = useCallback(
    async (silent = true) => {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        return false;
      }

      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        if (!silent) {
          showToast(
            "error",
            "Konfigurasi Belum Lengkap",
            "NEXT_PUBLIC_VAPID_PUBLIC_KEY belum terbaca di build Vercel.",
          );
        }
        return false;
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
        if (!silent) {
          const errData = await res.json().catch(() => ({}));
          showToast(
            "error",
            `Gagal Terhubung (${res.status})`,
            errData.error || "Gagal menyimpan token notifikasi ke server.",
          );
        }
        return false;
      }

      return true;
    },
    [showToast],
  );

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
        .select("id, judul, tanggal, jam, kategori, selesai, alarm_aktif")
        .eq("user_id", user.id)
        .order("tanggal", { ascending: true })
        .order("jam", { ascending: true });

      setEvents((data as ScheduleEvent[]) || []);
      setLoading(false);

      // Auto-sync perangkat di latar belakang jika izin sudah granted
      syncPushSubscription(true).catch(() => {});
    };

    loadEvents();
  }, [supabase, syncPushSubscription]);

  const handleEnableNotif = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast(
        "error",
        "Browser Tidak Mendukung",
        "Di iPhone, gunakan Share → Add to Home Screen terlebih dahulu.",
      );
      return;
    }

    const perm = await Notification.requestPermission();
    setNotifPerm(perm);

    if (perm !== "granted") {
      showToast(
        "error",
        "Izin Notifikasi Ditolak",
        "Aktifkan izin notifikasi di pengaturan situs browser agar alarm bisa masuk.",
      );
      return;
    }

    try {
      const ok = await syncPushSubscription(false);
      if (!ok) return;

      playAlarmChime();

      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("Alarm Belajar CPNS Aktif!", {
        body: "Pengingat jadwal akan tetap masuk meskipun aplikasi ditutup.",
        icon: "/app-icon.png",
        badge: "/app-icon.png",
      });

      showToast(
        "success",
        "Perangkat Terdaftar",
        "Notifikasi HP aktif! Alarm jadwal yang ON akan otomatis masuk ke perangkat ini.",
      );
    } catch (err) {
      showToast(
        "error",
        "Gagal Mengaktifkan Alarm",
        err instanceof Error ? err.message : String(err),
      );
    }
  };

  const toggleAlarm = async (ev: ScheduleEvent) => {
    const isCurrentlyOn = ev.alarm_aktif !== false && notifPerm === "granted";

    // Matikan alarm untuk jadwal ini
    if (isCurrentlyOn) {
      setEvents((prev) =>
        prev.map((i) => (i.id === ev.id ? { ...i, alarm_aktif: false } : i)),
      );
      await supabase
        .from("schedule_events")
        .update({ alarm_aktif: false })
        .eq("id", ev.id);

      showToast(
        "success",
        "Alarm Dimatikan",
        `Pengingat untuk "${ev.judul}" tidak akan dibunyikan.`,
      );
      return;
    }

    // Nyalakan alarm (sekaligus minta izin & daftarkan perangkat jika belum)
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast(
        "error",
        "Browser Tidak Mendukung",
        "Di iPhone, gunakan Share → Add to Home Screen terlebih dahulu.",
      );
      return;
    }

    let perm = Notification.permission;
    const wasGranted = perm === "granted";

    if (!wasGranted) {
      perm = await Notification.requestPermission();
      setNotifPerm(perm);
      if (perm !== "granted") {
        showToast(
          "error",
          "Izin Notifikasi Ditolak",
          "Aktifkan izin notifikasi di pengaturan situs browser untuk menyalakan alarm.",
        );
        return;
      }
    }

    try {
      const ok = await syncPushSubscription(false);
      if (!ok) return;

      setEvents((prev) =>
        prev.map((i) => (i.id === ev.id ? { ...i, alarm_aktif: true } : i)),
      );
      await supabase
        .from("schedule_events")
        .update({ alarm_aktif: true })
        .eq("id", ev.id);

      playAlarmChime();

      if (!wasGranted) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification("Perangkat Terdaftar & Alarm Aktif!", {
          body: `Pengingat "${ev.judul}" pukul ${ev.jam.slice(0, 5)} sudah siap.`,
          icon: "/app-icon.png",
          badge: "/app-icon.png",
        });
        showToast(
          "success",
          "Perangkat Terdaftar & Alarm ON",
          `HP berhasil terhubung. "${ev.judul}" akan berbunyi pukul ${ev.jam.slice(0, 5)}.`,
        );
      } else {
        showToast(
          "success",
          "Alarm Diaktifkan",
          `"${ev.judul}" akan mengingatkanmu pukul ${ev.jam.slice(0, 5)}.`,
        );
      }
    } catch (err) {
      showToast(
        "error",
        "Gagal Mengaktifkan Alarm",
        err instanceof Error ? err.message : String(err),
      );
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

    const { data, error } = await supabase
      .from("schedule_events")
      .insert({
        user_id: userId,
        judul: form.judul.trim(),
        tanggal: form.tanggal,
        jam: form.jam,
        kategori: form.kategori,
        timezone: userTz,
        selesai: false,
        alarm_aktif: true,
      })
      .select("id, judul, tanggal, jam, kategori, selesai, alarm_aktif")
      .single();

    if (error) {
      showToast("error", "Gagal Menyimpan Jadwal", error.message);
      setSaving(false);
      return;
    }

    if (data) {
      setEvents((prev) =>
        [...prev, data as ScheduleEvent].sort((a, b) =>
          `${a.tanggal}${a.jam}`.localeCompare(`${b.tanggal}${b.jam}`),
        ),
      );
      setSelectedDate(form.tanggal);
      setForm((prev) => ({ ...prev, judul: "" }));

      if (notifPerm === "granted") {
        syncPushSubscription(true).catch(() => {});
        showToast(
          "success",
          "Jadwal & Alarm Tersimpan",
          `Pengingat otomatis siap berbunyi pukul ${form.jam}.`,
        );
      } else {
        showToast(
          "success",
          "Jadwal Tersimpan",
          "Klik tombol Alarm OFF pada agenda untuk menyalakan notifikasi ke HP.",
        );
      }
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
    showToast(
      "success",
      "Jadwal Dihapus",
      "Agenda telah dihapus dari kalender.",
    );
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
            Atur blok waktu belajar harian & kelola alarm pengingat langsung di
            tiap agenda.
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

            {/* Banner cepat jika izin notifikasi HP belum dinyalakan */}
            {notifPerm !== "granted" && (
              <button
                type="button"
                onClick={handleEnableNotif}
                className="w-full p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-bold flex items-center gap-2 text-left hover:bg-amber-100/70 dark:hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 shrink-0" />
                <span>Notifikasi HP belum aktif. Ketuk untuk nyalakan.</span>
              </button>
            )}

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
                          {ev.jam.slice(0, 5)} {ev.judul}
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
                {selectedDayEvents.map((ev) => {
                  const isAlarmOn =
                    ev.alarm_aktif !== false && notifPerm === "granted";

                  return (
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
                            Pukul {ev.jam.slice(0, 5)} •{" "}
                            {KATEGORI_STYLE[ev.kategori].label}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        {/* Toggle Alarm ON / OFF */}
                        <button
                          type="button"
                          onClick={() => toggleAlarm(ev)}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                            isAlarmOn
                              ? "bg-emerald-500 text-white hover:bg-emerald-600 shadow-xs"
                              : "bg-white/75 dark:bg-black/25 text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-black/40"
                          }`}
                          title={
                            isAlarmOn
                              ? "Matikan alarm jadwal ini"
                              : "Nyalakan alarm jadwal ini"
                          }
                        >
                          {isAlarmOn ? (
                            <BellRing className="w-3 h-3" />
                          ) : (
                            <BellOff className="w-3 h-3" />
                          )}
                          <span>{isAlarmOn ? "Alarm ON" : "Alarm OFF"}</span>
                        </button>

                        <a
                          href={getGoogleCalendarUrl(ev)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white/75 dark:bg-black/25 hover:bg-white inline-flex items-center gap-1 transition-colors"
                          title="Simpan ke Google Calendar"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>GCal</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => deleteEvent(ev.id)}
                          className="p-1.5 rounded-xl bg-white/75 dark:bg-black/25 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                          title="Hapus jadwal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Toast Card */}
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div
            className={`relative overflow-hidden rounded-3xl bg-white/95 dark:bg-[#141829]/95 backdrop-blur-xl border shadow-[0_20px_50px_-12px_rgba(15,23,42,0.28)] p-3.5 ${
              toast.type === "success"
                ? "border-emerald-200/80 dark:border-emerald-500/30"
                : "border-rose-200/80 dark:border-rose-500/30"
            }`}
          >
            {/* Aksen garis gradien tipis di atas */}
            <div
              className={`absolute inset-x-0 top-0 h-1 ${
                toast.type === "success"
                  ? "bg-gradient-to-r from-emerald-400 via-[#6C5DD3] to-indigo-400"
                  : "bg-gradient-to-r from-rose-500 via-orange-400 to-rose-500"
              }`}
            />

            <div className="flex items-start gap-3 mt-0.5">
              <div
                className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                  toast.type === "success"
                    ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                }`}
              >
                {toast.type === "success" ? (
                  <CheckCircle2 className="w-4.5 h-4.5" />
                ) : (
                  <AlertCircle className="w-4.5 h-4.5" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                  {toast.title}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {toast.text}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setToast(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
