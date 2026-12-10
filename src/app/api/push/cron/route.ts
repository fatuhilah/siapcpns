import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

function getDateTimeInZone(now: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const get = (type: string) =>
      parts.find((p) => p.type === type)?.value || "";
    return {
      dateStr: `${get("year")}-${get("month")}-${get("day")}`,
      timeStr: `${get("hour")}:${get("minute")}`,
    };
  } catch {
    // Fallback ke WIB jika string timezone tidak dikenali
    return getDateTimeInZone(now, "Asia/Jakarta");
  }
}

function getTzLabel(timeZone: string) {
  const map: Record<string, string> = {
    "Asia/Jakarta": "WIB",
    "Asia/Pontianak": "WIB",
    "Asia/Makassar": "WITA",
    "Asia/Jayapura": "WIT",
  };
  if (map[timeZone]) return map[timeZone];
  try {
    const parts = new Intl.DateTimeFormat("id-ID", {
      timeZone,
      timeZoneName: "short",
    }).formatToParts(new Date());
    return parts.find((p) => p.type === "timeZoneName")?.value || "";
  } catch {
    return "";
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret =
    searchParams.get("secret") ||
    req.headers.get("authorization")?.replace("Bearer ", "");

  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Invalid cron secret" }, { status: 401 });
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return NextResponse.json(
      { error: "VAPID keys belum diset" },
      { status: 500 },
    );
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@cpns.local",
    publicKey,
    privateKey,
  );

  const supabaseAdmin = createAdminClient();
  const now = new Date();

  // Ambil jadwal yang belum selesai di rentang tanggal hari ini (WIB s/d WIT)
  const wib = getDateTimeInZone(now, "Asia/Jakarta");
  const wit = getDateTimeInZone(now, "Asia/Jayapura");
  const candidateDates = Array.from(new Set([wib.dateStr, wit.dateStr]));

  const { data: events, error } = await supabaseAdmin
    .from("schedule_events")
    .select("id, user_id, judul, tanggal, jam, kategori, timezone")
    .in("tanggal", candidateDates)
    .eq("selesai", false)
    .eq("alarm_aktif", true);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const dueEvents = (events || []).filter((ev) => {
    const tz = ev.timezone || "Asia/Jakarta";
    const localNow = getDateTimeInZone(now, tz);
    return (
      ev.tanggal === localNow.dateStr && ev.jam.slice(0, 5) === localNow.timeStr
    );
  });

  let sentCount = 0;

  for (const ev of dueEvents) {
    const { data: subs } = await supabaseAdmin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", ev.user_id);

    for (const sub of subs || []) {
      try {
        const tzLabel = getTzLabel(ev.timezone || "Asia/Jakarta");

        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify({
            title: `⏰ ${ev.judul}`,
            body: `Sesi ${ev.kategori.toUpperCase()} jam ${ev.jam.slice(0, 5)} ${tzLabel} sudah dimulai. Ketuk untuk buka dashboard!`,
            url: "/jadwal",
            kategori: ev.kategori,
          }),
        );
        sentCount++;
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 410 || statusCode === 404) {
          await supabaseAdmin
            .from("push_subscriptions")
            .delete()
            .eq("id", sub.id);
        }
      }
    }
  }

  return NextResponse.json({
    checkedWIB: `${wib.dateStr} ${wib.timeStr}`,
    due: dueEvents.length,
    sent: sentCount,
  });
}
