"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  CheckCircle2,
  Circle,
  Filter,
  ListChecks,
  Plus,
  Trash2,
} from "lucide-react";

type SubtesTodo = "TWK" | "TIU" | "TKP" | "SKB" | "Umum";
type FilterStatus = "semua" | "aktif" | "selesai";

interface StudyTodo {
  id: string;
  judul: string;
  subtes: SubtesTodo;
  target_tanggal: string | null;
  selesai: boolean;
  created_at: string;
}

const SUBTES_BADGE: Record<SubtesTodo, string> = {
  TWK: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  TIU: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  TKP: "bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-300",
  SKB: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Umum: "bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200",
};

export default function ProgressPage() {
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [todos, setTodos] = useState<StudyTodo[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [filterStatus, setFilterStatus] = useState<FilterStatus>("semua");
  const [filterSubtes, setFilterSubtes] = useState<SubtesTodo | "semua">(
    "semua",
  );

  const [judul, setJudul] = useState("");
  const [subtes, setSubtes] = useState<SubtesTodo>("TIU");
  const [targetTanggal, setTargetTanggal] = useState("");

  useEffect(() => {
    const loadTodos = async () => {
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
        .from("study_todos")
        .select("id, judul, subtes, target_tanggal, selesai, created_at")
        .eq("user_id", user.id)
        .order("selesai", { ascending: true })
        .order("created_at", { ascending: false });

      setTodos((data as StudyTodo[]) || []);
      setLoading(false);
    };

    loadTodos();
  }, [supabase]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !judul.trim()) return;
    setSaving(true);

    const { data } = await supabase
      .from("study_todos")
      .insert({
        user_id: userId,
        judul: judul.trim(),
        subtes,
        target_tanggal: targetTanggal || null,
        selesai: false,
      })
      .select("id, judul, subtes, target_tanggal, selesai, created_at")
      .single();

    if (data) {
      setTodos((prev) => [data as StudyTodo, ...prev]);
      setJudul("");
      setTargetTanggal("");
    }
    setSaving(false);
  };

  const toggleTodo = async (item: StudyTodo) => {
    const next = !item.selesai;
    setTodos((prev) =>
      prev.map((t) => (t.id === item.id ? { ...t, selesai: next } : t)),
    );
    await supabase
      .from("study_todos")
      .update({ selesai: next })
      .eq("id", item.id);
  };

  const deleteTodo = async (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    await supabase.from("study_todos").delete().eq("id", id);
  };

  const clearCompleted = async () => {
    const completedIds = todos.filter((t) => t.selesai).map((t) => t.id);
    if (completedIds.length === 0) return;
    setTodos((prev) => prev.filter((t) => !t.selesai));
    await supabase.from("study_todos").delete().in("id", completedIds);
  };

  const stats = useMemo(() => {
    const total = todos.length;
    const done = todos.filter((t) => t.selesai).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, aktif: total - done, pct };
  }, [todos]);

  const visibleTodos = useMemo(() => {
    return todos.filter((item) => {
      if (filterStatus === "aktif" && item.selesai) return false;
      if (filterStatus === "selesai" && !item.selesai) return false;
      if (filterSubtes !== "semua" && item.subtes !== filterSubtes)
        return false;
      return true;
    });
  }, [todos, filterStatus, filterSubtes]);

  const softInputClass =
    "w-full px-4 py-2.5 text-xs font-bold rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <ListChecks className="w-6 h-6 text-[#6C5DD3]" />
          Progress Belajar & To-Do List
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Catat target belajar harian/mingguan dan centang yang sudah beres biar
          progres selalu terukur.
        </p>
      </div>

      {/* Ringkasan Progress Bar */}
      <div className="edu-card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
              Capaian To-Do Belajar
            </p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              {stats.done} dari {stats.total} tugas selesai{" "}
              <span className="text-[#6C5DD3] dark:text-indigo-400">
                ({stats.pct}%)
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
              {stats.aktif} Aktif
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              {stats.done} Selesai
            </span>
          </div>
        </div>

        <div className="w-full h-3 rounded-full bg-[#F4F5FC] dark:bg-[#1C2136] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#6C5DD3] to-emerald-400 transition-all duration-500"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* Form Tambah To-Do */}
      <form onSubmit={handleAdd} className="edu-card p-5 md:p-6 space-y-3.5">
        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
          Tambah Target / Aktivitas Belajar
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Misal: Review 25 soal Penalaran Matriks & catat pola"
              className={softInputClass}
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={subtes}
              onChange={(e) => setSubtes(e.target.value as SubtesTodo)}
              className={softInputClass}
            >
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
              <option value="SKB">SKB</option>
              <option value="Umum">Umum</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={targetTanggal}
              onChange={(e) => setTargetTanggal(e.target.value)}
              className={softInputClass}
              title="Target tanggal (opsional)"
            />
          </div>

          <button
            type="submit"
            disabled={saving || loading}
            className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold shadow-[0_8px_20px_-4px_rgba(108,93,211,0.45)] disabled:opacity-60 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? "Menyimpan..." : "Tambah"}</span>
          </button>
        </div>
      </form>

      {/* Daftar To-Do + Filter */}
      <div className="edu-card p-5 md:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] w-fit">
            {(
              [
                { id: "semua", label: "Semua" },
                { id: "aktif", label: "Belum Selesai" },
                { id: "selesai", label: "Selesai" },
              ] as { id: FilterStatus; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterStatus === tab.id
                    ? "bg-[#6C5DD3] text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                value={filterSubtes}
                onChange={(e) =>
                  setFilterSubtes(e.target.value as SubtesTodo | "semua")
                }
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#F4F5FC] dark:bg-[#1C2136] text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="semua">Semua Subtes</option>
                <option value="TWK">TWK</option>
                <option value="TIU">TIU</option>
                <option value="TKP">TKP</option>
                <option value="SKB">SKB</option>
                <option value="Umum">Umum</option>
              </select>
            </div>

            {stats.done > 0 && (
              <button
                type="button"
                onClick={clearCompleted}
                className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
              >
                Bersihkan Selesai
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <p className="text-xs font-bold text-slate-400 py-10 text-center">
            Memuat to-do...
          </p>
        ) : visibleTodos.length === 0 ? (
          <div className="rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 py-10 px-4 text-center">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Belum ada item to-do yang cocok dengan filter ini
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Tambahkan target belajar baru di form atas.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleTodos.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F4F5FC]/80 dark:bg-[#1C2136]/60 hover:bg-[#ECEEFE] dark:hover:bg-[#1C2136] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleTodo(item)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                  {item.selesai ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs sm:text-sm font-bold break-words ${
                        item.selesai
                          ? "line-through text-slate-400 dark:text-slate-500"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {item.judul}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          SUBTES_BADGE[item.subtes]
                        }`}
                      >
                        {item.subtes}
                      </span>
                      {item.target_tanggal && (
                        <span className="text-[11px] font-semibold text-slate-400">
                          Target: {item.target_tanggal}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => deleteTodo(item.id)}
                  className="p-2 rounded-xl bg-white dark:bg-[#141829] text-rose-500 hover:bg-rose-500 hover:text-white transition-colors shrink-0 cursor-pointer"
                  title="Hapus to-do"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
