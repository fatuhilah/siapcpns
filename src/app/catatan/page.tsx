"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { playAlarmChime } from "@/lib/calendar-alarm";
import { KONFIG_JALUR } from "@/lib/cpns-data";
import { JalurFormasi, QuickNote } from "@/types/cpns";
import {
  Pause,
  Play,
  Plus,
  RotateCcw,
  StickyNote,
  Timer,
  Trash2,
} from "lucide-react";

type WarnaNote = QuickNote["warna"];

const NOTE_STYLES: Record<
  WarnaNote,
  { card: string; dot: string; badge: string }
> = {
  yellow: {
    card: "bg-[#FFF9DB] dark:bg-amber-950/45 shadow-[0_12px_28px_-12px_rgba(245,158,11,0.25)]",
    dot: "bg-amber-400",
    badge: "bg-amber-400/25 text-amber-800 dark:text-amber-300",
  },
  blue: {
    card: "bg-[#E6F4FF] dark:bg-sky-950/45 shadow-[0_12px_28px_-12px_rgba(14,165,233,0.25)]",
    dot: "bg-sky-400",
    badge: "bg-sky-400/25 text-sky-800 dark:text-sky-300",
  },
  green: {
    card: "bg-[#E6FCF5] dark:bg-emerald-950/45 shadow-[0_12px_28px_-12px_rgba(16,185,129,0.25)]",
    dot: "bg-emerald-400",
    badge: "bg-emerald-400/25 text-emerald-800 dark:text-emerald-300",
  },
  rose: {
    card: "bg-[#FFF0F6] dark:bg-rose-950/45 shadow-[0_12px_28px_-12px_rgba(244,63,94,0.25)]",
    dot: "bg-rose-400",
    badge: "bg-rose-400/25 text-rose-800 dark:text-rose-300",
  },
  purple: {
    card: "bg-[#F3F0FF] dark:bg-indigo-950/55 shadow-[0_12px_28px_-12px_rgba(108,93,211,0.28)]",
    dot: "bg-[#6C5DD3]",
    badge: "bg-[#6C5DD3]/20 text-[#6C5DD3] dark:text-indigo-300",
  },
};

function formatTime(totalSeconds: number) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function CatatanPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [catMinutes, setCatMinutes] = useState(100);
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [loading, setLoading] = useState(true);

  const [modeLabel, setModeLabel] = useState("Pomodoro Fokus (25m)");
  const [initialSeconds, setInitialSeconds] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [warna, setWarna] = useState<WarnaNote>("purple");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const [{ data: profile }, { data: noteRows }] = await Promise.all([
        supabase
          .from("profiles")
          .select("jalur_formasi")
          .eq("id", user.id)
          .single(),
        supabase
          .from("quick_notes")
          .select("id, judul, isi, warna, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false }),
      ]);

      const jf = (profile?.jalur_formasi as JalurFormasi) || "umum";
      if (KONFIG_JALUR[jf]) {
        setCatMinutes(KONFIG_JALUR[jf].durasiMenit);
      }

      setNotes(
        (noteRows || []).map((n) => ({
          id: n.id,
          judul: n.judul,
          isi: n.isi,
          warna: n.warna as WarnaNote,
          updatedAt: n.updated_at,
        })),
      );
      setLoading(false);
    };

    load();
  }, [supabase]);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playAlarmChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [running]);

  const selectPreset = (label: string, mins: number) => {
    setRunning(false);
    setModeLabel(label);
    setInitialSeconds(mins * 60);
    setSecondsLeft(mins * 60);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !judul.trim() || !isi.trim()) return;
    setSaving(true);

    const { data } = await supabase
      .from("quick_notes")
      .insert({
        user_id: userId,
        judul: judul.trim(),
        isi: isi.trim(),
        warna,
      })
      .select("id, judul, isi, warna, updated_at")
      .single();

    if (data) {
      setNotes((prev) => [
        {
          id: data.id,
          judul: data.judul,
          isi: data.isi,
          warna: data.warna as WarnaNote,
          updatedAt: data.updated_at,
        },
        ...prev,
      ]);
      setJudul("");
      setIsi("");
    }
    setSaving(false);
  };

  const handleDeleteNote = async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await supabase.from("quick_notes").delete().eq("id", id);
  };

  const softInputClass =
    "w-full px-4 py-2.5 text-xs font-semibold rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <StickyNote className="w-6 h-6 text-[#6C5DD3]" />
          Catatan Cepat & Timer Fokus
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Simpan rumus kilat / jembatan keledai SKD dan latih ketahanan waktu
          simulasi CAT.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Kartu Timer Ungu Gradasi + Form Sticky Note */}
        <div className="lg:col-span-4 space-y-5">
          {/* Timer Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#7459D9] via-[#6554D1] to-[#503EC2] text-white p-6 shadow-[0_18px_40px_-12px_rgba(95,75,210,0.55)] space-y-4 relative overflow-hidden">
            <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/10 blur-xl" />

            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm flex items-center gap-2">
                <Timer className="w-4 h-4 text-amber-300" />
                Timer Belajar
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
                {modeLabel}
              </span>
            </div>

            <div className="py-5 text-center rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
              <p className="text-4xl font-extrabold tracking-wider font-mono">
                {formatTime(secondsLeft)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => selectPreset("Pomodoro (25m)", 25)}
                className="py-2 px-2 rounded-xl text-[11px] font-bold bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                25m Fokus
              </button>
              <button
                type="button"
                onClick={() => selectPreset("Rehat (5m)", 5)}
                className="py-2 px-2 rounded-xl text-[11px] font-bold bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                5m Rehat
              </button>
              <button
                type="button"
                onClick={() => selectPreset(`CAT (${catMinutes}m)`, catMinutes)}
                className="py-2 px-2 rounded-xl text-[11px] font-extrabold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
              >
                CAT {catMinutes}m
              </button>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="flex-1 py-2.5 rounded-2xl bg-white text-[#6554D1] hover:bg-indigo-50 text-xs font-extrabold flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
              >
                {running ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>{running ? "Jeda Timer" : "Mulai Fokus"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(initialSeconds);
                }}
                className="p-2.5 rounded-2xl bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                title="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Form Sticky Note Baru */}
          <form onSubmit={handleAddNote} className="edu-card p-5 space-y-3.5">
            <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Buat Sticky Note Baru
            </h2>

            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Judul (misal: Rumus Cepat Deret TIU)"
              className={softInputClass}
            />

            <textarea
              rows={4}
              required
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis poin hafalan, pasal krusial, atau trik eliminasi TKP..."
              className={softInputClass}
            />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                {(Object.keys(NOTE_STYLES) as WarnaNote[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWarna(w)}
                    aria-label={`Warna ${w}`}
                    className={`w-6 h-6 rounded-full ${NOTE_STYLES[w].dot} cursor-pointer transition-transform ${
                      warna === w
                        ? "scale-115 ring-2 ring-offset-2 ring-[#6C5DD3] dark:ring-offset-[#141829]"
                        : "opacity-75 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={saving || loading}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold shadow-[0_8px_20px_-4px_rgba(108,93,211,0.45)] disabled:opacity-60 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan</span>
              </button>
            </div>
          </form>
        </div>

        {/* Kolom Kanan: Papan Sticky Notes */}
        <div className="lg:col-span-8">
          {loading ? (
            <div className="edu-card p-10 text-center text-xs font-bold text-slate-400">
              Memuat catatan...
            </div>
          ) : notes.length === 0 ? (
            <div className="edu-card p-12 text-center">
              <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
                Papan catatan masih kosong
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Catat poin hafalan pertamamu lewat panel di sebelah kiri.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className={`p-5 rounded-3xl flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5 ${
                    NOTE_STYLES[note.warna].card
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-snug">
                        {note.judul}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(note.id)}
                        className="p-1.5 rounded-xl bg-black/5 dark:bg-white/10 text-slate-600 hover:bg-rose-500 hover:text-white dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                        title="Hapus catatan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-pre-wrap mt-2.5 leading-relaxed">
                      {note.isi}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
