"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { INITIAL_MATERI_SKD } from "@/lib/cpns-data";
import { KategoriSKD, MateriItem, StatusMateri } from "@/types/cpns";
import {
  Award,
  BookOpenCheck,
  Brain,
  Briefcase,
  HeartHandshake,
  Plus,
  Trash2,
} from "lucide-react";

type TabKategori = KategoriSKD | "SKB";

interface SkbRow {
  id: string;
  judul: string;
  deskripsi: string;
  status: StatusMateri;
}

const KATEGORI_CARD_STYLE: Record<
  TabKategori,
  { subtitle: string; iconBg: string; barColor: string; Icon: typeof Award }
> = {
  TWK: {
    subtitle: "Wawasan Kebangsaan",
    iconBg: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-500",
    barColor: "bg-emerald-500",
    Icon: Award,
  },
  TIU: {
    subtitle: "Intelegensia Umum",
    iconBg: "bg-amber-50 dark:bg-amber-500/15 text-amber-500",
    barColor: "bg-amber-500",
    Icon: Brain,
  },
  TKP: {
    subtitle: "Karakteristik Pribadi",
    iconBg:
      "bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-400",
    barColor: "bg-[#6C5DD3]",
    Icon: HeartHandshake,
  },
  SKB: {
    subtitle: "Kompetensi Bidang",
    iconBg: "bg-sky-50 dark:bg-sky-500/15 text-sky-500",
    barColor: "bg-sky-500",
    Icon: Briefcase,
  },
};

const STATUS_META: Record<StatusMateri, { label: string; activeCls: string }> =
  {
    belum: {
      label: "Belum",
      activeCls:
        "bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900 shadow-xs",
    },
    proses: {
      label: "Proses Drill",
      activeCls: "bg-amber-500 text-white shadow-sm shadow-amber-500/30",
    },
    paham: {
      label: "Paham",
      activeCls: "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30",
    },
  };

export default function MateriPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKategori>("TWK");
  const [progressMap, setProgressMap] = useState<Record<string, StatusMateri>>(
    {},
  );
  const [skbList, setSkbList] = useState<SkbRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [skbJudul, setSkbJudul] = useState("");
  const [skbDeskripsi, setSkbDeskripsi] = useState("");
  const [addingSkb, setAddingSkb] = useState(false);

  useEffect(() => {
    const loadMateri = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const [progRes, skbRes] = await Promise.all([
        supabase
          .from("materi_progress")
          .select("materi_id, status")
          .eq("user_id", user.id),
        supabase
          .from("skb_items")
          .select("id, judul, deskripsi, status")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

      const map: Record<string, StatusMateri> = {};
      (progRes.data || []).forEach((row) => {
        map[row.materi_id] = row.status as StatusMateri;
      });
      setProgressMap(map);
      setSkbList((skbRes.data as SkbRow[]) || []);
      setLoading(false);
    };

    loadMateri();
  }, [supabase]);

  const skdItems: MateriItem[] = useMemo(
    () =>
      INITIAL_MATERI_SKD.map((item) => ({
        ...item,
        status: progressMap[item.id] || "belum",
      })),
    [progressMap],
  );

  const updateSkdStatus = async (materiId: string, status: StatusMateri) => {
    if (!userId) return;
    setProgressMap((prev) => ({ ...prev, [materiId]: status }));

    await supabase.from("materi_progress").upsert(
      {
        user_id: userId,
        materi_id: materiId,
        status,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,materi_id" },
    );
  };

  const handleAddSkb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !skbJudul.trim()) return;
    setAddingSkb(true);

    const { data } = await supabase
      .from("skb_items")
      .insert({
        user_id: userId,
        judul: skbJudul.trim(),
        deskripsi: skbDeskripsi.trim(),
        status: "belum",
      })
      .select("id, judul, deskripsi, status")
      .single();

    if (data) {
      setSkbList((prev) => [...prev, data as SkbRow]);
      setSkbJudul("");
      setSkbDeskripsi("");
    }
    setAddingSkb(false);
  };

  const updateSkbStatus = async (id: string, status: StatusMateri) => {
    setSkbList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item)),
    );
    await supabase.from("skb_items").update({ status }).eq("id", id);
  };

  const deleteSkb = async (id: string) => {
    setSkbList((prev) => prev.filter((item) => item.id !== id));
    await supabase.from("skb_items").delete().eq("id", id);
  };

  const summary = useMemo(() => {
    const calc = (items: { status: StatusMateri }[]) => {
      if (items.length === 0) return { done: 0, total: 0, pct: 0 };
      const done = items.filter((i) => i.status === "paham").length;
      return {
        done,
        total: items.length,
        pct: Math.round((done / items.length) * 100),
      };
    };

    return {
      TWK: calc(skdItems.filter((i) => i.kategori === "TWK")),
      TIU: calc(skdItems.filter((i) => i.kategori === "TIU")),
      TKP: calc(skdItems.filter((i) => i.kategori === "TKP")),
      SKB: calc(skbList),
    };
  }, [skdItems, skbList]);

  const filteredSkd = skdItems.filter((i) => i.kategori === activeTab);

  const softInputClass =
    "w-full px-4 py-2.5 text-xs font-medium rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <BookOpenCheck className="w-6 h-6 text-[#6C5DD3]" />
          Checklist Materi SKD & SKB
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Kisi-kisi resmi Kepmenpan RB No. 674 Tahun 2026 & topik khusus formasi
          SKB pilihanmu.
        </p>
      </div>

      {/* 4 Kartu Overview Bergaya Edu-Center */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(["TWK", "TIU", "TKP", "SKB"] as TabKategori[]).map((kat) => {
          const stat = summary[kat];
          const meta = KATEGORI_CARD_STYLE[kat];
          const Icon = meta.Icon;
          const isActive = activeTab === kat;

          return (
            <button
              key={kat}
              type="button"
              onClick={() => setActiveTab(kat)}
              className={`edu-card text-left p-5 transition-all cursor-pointer relative overflow-hidden ${
                isActive
                  ? "ring-2 ring-[#6C5DD3] -translate-y-0.5"
                  : "hover:-translate-y-0.5 opacity-90 hover:opacity-100"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-lg font-extrabold text-slate-900 dark:text-white leading-none">
                    {kat}
                  </span>
                  <p className="text-[11px] font-medium text-slate-400 mt-1">
                    {meta.subtitle}
                  </p>
                </div>
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${meta.iconBg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#F4F5FC] dark:bg-[#1C2136] mt-4 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${meta.barColor}`}
                  style={{ width: `${stat.pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between mt-2.5 text-[11px] font-bold">
                <span className="text-slate-500 dark:text-slate-400">
                  {stat.done}/{stat.total} Paham
                </span>
                <span className="text-[#6C5DD3] dark:text-indigo-400">
                  {stat.pct}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Konten Sub-Materi SKD */}
      {activeTab !== "SKB" ? (
        <div className="edu-card p-5 md:p-6 space-y-3.5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Rincian Kisi-Kisi {activeTab}
            </h2>
            <span className="px-3 py-1 rounded-full bg-[#F4F5FC] dark:bg-[#1C2136] text-[11px] font-bold text-[#6C5DD3] dark:text-indigo-300">
              {filteredSkd.length} Sub-Materi
            </span>
          </div>

          {loading ? (
            <p className="text-xs text-slate-400 py-10 text-center">
              Memuat materi...
            </p>
          ) : (
            filteredSkd.map((item) => (
              <div
                key={item.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 p-4 rounded-2xl bg-[#F4F5FC]/80 dark:bg-[#1C2136]/60 hover:bg-[#ECEEFE] dark:hover:bg-[#1C2136] transition-colors"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.grup && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold bg-white dark:bg-[#141829] text-[#6C5DD3] dark:text-indigo-300 shadow-2xs">
                        {item.grup}
                      </span>
                    )}
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {item.judul}
                    </h3>
                    {item.badge && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/15 text-rose-600 dark:text-rose-300">
                        {item.badge} 2026
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {item.deskripsi}
                  </p>
                </div>

                {/* Segmented Pill Status */}
                <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#141829] shrink-0 self-start md:self-center shadow-2xs">
                  {(["belum", "proses", "paham"] as StatusMateri[]).map(
                    (st) => {
                      const active = item.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateSkdStatus(item.id, st)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            active
                              ? STATUS_META[st].activeCls
                              : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          }`}
                        >
                          {STATUS_META[st].label}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Tab Khusus SKB */
        <div className="space-y-5">
          <form
            onSubmit={handleAddSkb}
            className="edu-card p-5 md:p-6 space-y-3.5"
          >
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Tambah Kisi-Kisi SKB Formasi Kamu
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <input
                  type="text"
                  required
                  value={skbJudul}
                  onChange={(e) => setSkbJudul(e.target.value)}
                  placeholder="Topik SKB (misal: UU ASN No. 20 Tahun 2023)"
                  className={softInputClass}
                />
              </div>
              <div className="md:col-span-5">
                <input
                  type="text"
                  value={skbDeskripsi}
                  onChange={(e) => setSkbDeskripsi(e.target.value)}
                  placeholder="Catatan / cakupan bab (opsional)"
                  className={softInputClass}
                />
              </div>
              <button
                type="submit"
                disabled={addingSkb}
                className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold shadow-[0_8px_20px_-4px_rgba(108,93,211,0.45)] disabled:opacity-60 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </div>
          </form>

          <div className="edu-card p-5 md:p-6 space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Daftar Materi SKB ({skbList.length})
            </h2>
            {skbList.length === 0 ? (
              <div className="rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 py-10 px-4 text-center">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Belum ada topik SKB yang ditambahkan
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Masukkan daftar materi sesuai jabatan/instansi yang lo incar
                  di form atas.
                </p>
              </div>
            ) : (
              skbList.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-2xl bg-[#F4F5FC]/80 dark:bg-[#1C2136]/60"
                >
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {item.judul}
                    </h3>
                    {item.deskripsi && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.deskripsi}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#141829]">
                      {(["belum", "proses", "paham"] as StatusMateri[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateSkbStatus(item.id, st)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              item.status === st
                                ? STATUS_META[st].activeCls
                                : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            }`}
                          >
                            {STATUS_META[st].label}
                          </button>
                        ),
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSkb(item.id)}
                      className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
                      title="Hapus materi SKB"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
