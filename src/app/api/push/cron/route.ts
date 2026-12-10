import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

function getCurrentWIBDateTime() {
  // Ubah ke 'Asia/Makassar' jika mayoritas user berada di WITA
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    timeStr: `${get("hour")}:${get("minute")}`,
  };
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
  const { dateStr, timeStr } = getCurrentWIBDateTime();

  // Cari seluruh agenda hari ini yang belum selesai
  const { data: events, error } = await supabaseAdmin
    .from("schedule_events")
    .select("id, user_id, judul, jam, kategori")
    .eq("tanggal", dateStr)
    .eq("selesai", false);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const dueEvents = (events || []).filter(
    (ev) => ev.jam.slice(0, 5) === timeStr,
  );
  let sentCount = 0;

  for (const ev of dueEvents) {
    const { data: subs } = await supabaseAdmin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", ev.user_id);

    for (const sub of subs || []) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify({
            title: `⏰ Waktunya: ${ev.judul}`,
            body: `Agenda ${ev.kategori.toUpperCase()} pukul ${timeStr} dimulai sekarang!`,
            url: "/jadwal",
          }),
        );
        sentCount++;
      } catch (err: unknown) {
        // Hapus subscription jika browser sudah mencabut izin (410 Gone)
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
    checked: `${dateStr} ${timeStr}`,
    due: dueEvents.length,
    sent: sentCount,
  });
}
