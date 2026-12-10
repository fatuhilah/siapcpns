"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { playAlarmChime, stopAlarmChime } from "@/lib/calendar-alarm";
import { ScheduleEvent } from "@/types/cpns";
import { BellRing, X } from "lucide-react";

function getTodayAndTime() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    dateStr: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    timeStr: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
  };
}

export default function ScheduleAlarmWatcher() {
  const supabase = createClient();
  const [activeAlarm, setActiveAlarm] = useState<ScheduleEvent | null>(null);

  // 1. Listener sinyal dari Service Worker (public/sw.js) saat push masuk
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
                judul: String(payload.title).replace(/^⏰\s*Waktunya:\s*/i, ""),
                tanggal: dateStr,
                jam: timeStr,
                kategori: "materi",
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

  // 2. Pengecekan jadwal langsung di dalam aplikasi setiap 20 detik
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
        .eq("selesai", false);

      if (!data || !isMounted) return;

      for (const ev of data as ScheduleEvent[]) {
        const evTime = ev.jam.slice(0, 5);
        const firedKey = `cpns_alarm_fired_${ev.id}_${dateStr}_${evTime}`;

        if (evTime === timeStr && !localStorage.getItem(firedKey)) {
          localStorage.setItem(firedKey, "1");
          setActiveAlarm(ev);
          playAlarmChime();

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(`Waktunya: ${ev.judul}`, {
              body: `Jadwal ${ev.kategori.toUpperCase()} pukul ${evTime} dimulai sekarang!`,
            });
          }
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

  if (!activeAlarm) return null;

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-[#6C5DD3] text-white rounded-2xl shadow-[0_14px_34px_-6px_rgba(108,93,211,0.6)] p-4 flex items-start justify-between gap-3 animate-bounce">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-white/20 shrink-0">
          <BellRing className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
            Alarm Belajar ({activeAlarm.jam.slice(0, 5)})
          </p>
          <p className="text-sm font-bold mt-0.5">{activeAlarm.judul}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          stopAlarmChime();
          setActiveAlarm(null);
        }}
        className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
        title="Matikan alarm"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
