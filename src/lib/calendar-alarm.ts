import { ScheduleEvent } from "@/types/cpns";

let alarmAudio: HTMLAudioElement | null = null;

// Putar file public/notif.mp3
export function playAlarmChime() {
  if (typeof window === "undefined") return;

  try {
    if (!alarmAudio) {
      alarmAudio = new Audio("/notif.mp3");
      alarmAudio.preload = "auto";
    }

    alarmAudio.pause();
    alarmAudio.currentTime = 0;

    alarmAudio.play().catch((err) => {
      // Browser biasanya memblokir autoplay audio kalau user belum pernah klik apa pun di halaman
      console.warn("Audio tertahan kebijakan autoplay browser:", err);
    });
  } catch (err) {
    console.warn("Gagal memutar notif.mp3:", err);
  }
}

// Hentikan suara alarm saat banner ditutup
export function stopAlarmChime() {
  if (!alarmAudio) return;
  alarmAudio.pause();
  alarmAudio.currentTime = 0;
}

function toCompactLocalDateTime(tanggal: string, jam: string, addMinutes = 0) {
  const [y, m, d] = tanggal.split("-").map(Number);
  const [hh, mm] = jam.split(":").map(Number);
  const dt = new Date(y, m - 1, d, hh, mm + addMinutes, 0);

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
}

// 1. Link langsung ke Google Calendar (Android & Web)
export function getGoogleCalendarUrl(ev: ScheduleEvent) {
  const start = toCompactLocalDateTime(ev.tanggal, ev.jam, 0);
  const end = toCompactLocalDateTime(ev.tanggal, ev.jam, 60);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `[CPNS 2026] ${ev.judul}`,
    details: `Kategori: ${ev.kategori.toUpperCase()} — Pengingat belajar dari CPNS Tracker 2026.`,
    dates: `${start}/${end}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// 2. Download file .ics dengan VALARM (Kalender iPhone / Android / Windows)
export function downloadIcsWithAlarm(ev: ScheduleEvent) {
  const start = toCompactLocalDateTime(ev.tanggal, ev.jam, 0);
  const end = toCompactLocalDateTime(ev.tanggal, ev.jam, 60);

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CPNS Tracker 2026//ID",
    "BEGIN:VEVENT",
    `UID:${ev.id}@cpnstracker2026`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:[CPNS 2026] ${ev.judul}`,
    `DESCRIPTION:Agenda belajar kategori ${ev.kategori}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:10 menit lagi jadwal belajar CPNS dimulai!",
    "END:VALARM",
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Waktunya mulai belajar CPNS sekarang!",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `alarm-cpns-${ev.tanggal}-${ev.jam.replace(":", "")}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
