"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { playAlarmChime, stopAlarmChime } from "@/lib/calendar-alarm";
import { ScheduleEvent } from "@/types/cpns";
import { BellRing, ArrowRight, VolumeX, Clock } from "lucide-react";

function getTodayAndTime() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    dateStr: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    timeStr: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
  };
}

function getLocalTzLabel() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const map: Record<string, string> = {
    "Asia/Jakarta": "WIB",
    "Asia/Pontianak": "WIB",
    "Asia/Makassar": "WITA",
    "Asia/Jayapura": "WIT",
  };
  if (map[tz]) return map[tz];
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: tz,
    timeZoneName: "short",
  }).formatToParts(new Date());
  return parts.find((p) => p.type === "timeZoneName")?.value || "";
}

export default function ScheduleAlarmWatcher() {
  const supabase = createClient();
  const [activeAlarm, setActiveAlarm] = useState<ScheduleEvent | null>(null);

  // 1. Tangkap sinyal push dari Service Worker saat aplikasi terbuka
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator))
      return;

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === "PLAY_ALARM_SOUND") {
        playAlarmChime();

        const payload = event.data?.payload;
        if (payload?.title) {
          const { dateStr, timeStr } = getTodayAndTime();
          setActiveAlarm(
            (prev) =>
              prev ?? {
                id: `push-${Date.now()}`,
                judul: String(payload.title).replace(/^[^\w\s]+\s*/i, ""),
                tanggal: dateStr,
                jam: timeStr,
                kategori: payload.kategori || "materi",
                selesai: false,
              },
          );
        }
      }
    };

    navigator.serviceWorker.addEventListener("message", handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", handleSwMessage);
    };
  }, []);

  // 2. Pengecekan jadwal otomatis tiap 20 detik
  useEffect(() => {
    let isMounted = true;

    const checkSchedule = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !isMounted) return;

      const { dateStr, timeStr } = getTodayAndTime();

      const { data } = await supabase
        .from("schedule_events")
        .select("id, judul, tanggal, jam, kategori, selesai")
        .eq("user_id", user.id)
        .eq("tanggal", dateStr)
        .eq("selesai", false)
        .eq("alarm_aktif", true);

      if (!data || !isMounted) return;

      for (const ev of data as ScheduleEvent[]) {
        const evTime = ev.jam.slice(0, 5);
        const firedKey = `cpns_alarm_fired_${ev.id}_${dateStr}_${evTime}`;

        if (evTime === timeStr && !localStorage.getItem(firedKey)) {
          localStorage.setItem(firedKey, "1");
          setActiveAlarm(ev);
          playAlarmChime();
          break;
        }
      }
    };

    checkSchedule();
    const interval = setInterval(checkSchedule, 20000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [supabase]);

  const handleDismiss = () => {
    stopAlarmChime();
    setActiveAlarm(null);
  };

  if (!activeAlarm) return null;

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[390px] z-50 animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="relative overflow-hidden rounded-3xl bg-white/95 dark:bg-[#141829]/95 backdrop-blur-xl border border-indigo-200/80 dark:border-indigo-500/30 shadow-[0_20px_50px_-12px_rgba(108,93,211,0.45)] p-4">
        {/* Garis aksen gradien di atas */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#7459D9] via-[#A78BFA] to-[#FBBF24]" />

        <div className="flex items-start gap-3.5 mt-1">
          {/* Ikon lonceng dengan efek pulse lembut */}
          <div className="relative shrink-0">
            <span className="absolute inset-0 rounded-2xl bg-[#6C5DD3]/30 animate-ping" />
            <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7459D9] to-[#503EC2] text-white flex items-center justify-center shadow-md shadow-[#6C5DD3]/30">
              <BellRing className="w-5 h-5" />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-500/20 text-[#6C5DD3] dark:text-indigo-300">
                {activeAlarm.kategori}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400">
                <Clock className="w-3 h-3" />
                {activeAlarm.jam.slice(0, 5)} {getLocalTzLabel()}
              </span>
            </div>

            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1 leading-snug">
              Waktunya: {activeAlarm.judul}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Fokus sebentar sekarang, satu langkah lebih dekat ke NIP 2026.
            </p>
          </div>
        </div>

        {/* Tombol aksi */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center gap-2">
          <Link
            href="/jadwal"
            onClick={handleDismiss}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#6C5DD3] hover:bg-[#5B4BC4] text-white text-xs font-extrabold transition-colors"
          >
            <span>Mulai Sesi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleDismiss}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>Matikan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
