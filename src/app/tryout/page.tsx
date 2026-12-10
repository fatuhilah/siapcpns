"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ATURAN_SKD_2026, cekKelulusanPG, KONFIG_JALUR } from "@/lib/cpns-data";
import { JalurFormasi, KategoriSKD, TryoutRecord } from "@/types/cpns";
import { LineChart as LineChartIcon, Plus, Trash2 } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function getLocalToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

function SubtestAreaCard({
  title,
  dataKey,
  color,
  gradId,
  maxScore,
  nabScore,
  data,
}: {
  title: string;
  dataKey: "twk" | "tiu" | "tkp";
  color: string;
  gradId: string;
  maxScore: number;
  nabScore: number;
  data: TryoutRecord[];
}) {
  return (
    <div className="edu-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            {title}
          </h3>
          <p className="text-[11px] font-medium text-slate-400">
            NAB{" "}
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {nabScore}
            </span>{" "}
            / Maks {maxScore}
          </p>
        </div>
        <span
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>

      {data.length === 0 ? (
        <div className="h-48 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 flex items-center justify-center text-xs font-semibold text-slate-400">
          Belum ada data {title}
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 10, left: -22, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke="#94a3b8"
                strokeOpacity={0.18}
              />
              <XAxis
                dataKey="nama"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "#94a3b8" }}
              />
              <YAxis
                domain={[0, maxScore]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "#94a3b8" }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "14px",
                  border: "none",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
                  backgroundColor: "#1e1b4b",
                  color: "#fff",
                  fontSize: "12px",
                }}
              />
              <ReferenceLine
                y={nabScore}
                stroke="#F43F5E"
                strokeDasharray="4 4"
                label={{
                  value: `NAB ${nabScore}`,
                  position: "insideTopRight",
                  fill: "#F43F5E",
                  fontSize: 10,
                }}
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                name={title}
                stroke={color}
                strokeWidth={2.75}
                fillOpacity={1}
                fill={`url(#${gradId})`}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default function TryoutPage() {
  const supabase = createClient();

  const [todayStr, setTodayStr] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [jalur, setJalur] = useState<JalurFormasi>("umum");
  const [records, setRecords] = useState<TryoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<KategoriSKD>("TWK");
  const [errorMsg, setErrorMsg] = useState("");

  const [form, setForm] = useState({
    nama: "",
    tanggal: "",
    twk: "",
    tiu: "",
    tkp: "",
  });

  useEffect(() => {
    const today = getLocalToday();
    setTodayStr(today);
    setForm((prev) => ({ ...prev, tanggal: prev.tanggal || today }));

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

      const [{ data: profile }, { data: list }] = await Promise.all([
        supabase
          .from("profiles")
          .select("jalur_formasi")
          .eq("id", user.id)
          .single(),
        supabase
          .from("tryout_records")
          .select("id, nama, tanggal, twk, tiu, tkp")
          .eq("user_id", user.id)
          .order("tanggal", { ascending: true })
          .order("created_at", { ascending: true }),
      ]);

      const jf = profile?.jalur_formasi as JalurFormasi;
      if (["umum", "cumlaude", "disabilitas", "papua"].includes(jf)) {
        setJalur(jf);
      }

      setRecords(list || []);
      setLoading(false);
    };

    load();
  }, [supabase]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setErrorMsg("");

    const twk = Number(form.twk);
    const tiu = Number(form.tiu);
    const tkp = Number(form.tkp);

    if (
      twk < 0 ||
      twk > ATURAN_SKD_2026.TWK.maks ||
      tiu < 0 ||
      tiu > ATURAN_SKD_2026.TIU.maks ||
      tkp < 0 ||
      tkp > ATURAN_SKD_2026.TKP.maks
    ) {
      setErrorMsg(
        "Rentang skor tidak valid: TWK (0–150), TIU (0–175), TKP (0–225).",
      );
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from("tryout_records")
      .insert({
        user_id: userId,
        nama: form.nama.trim(),
        tanggal: form.tanggal,
        twk,
        tiu,
        tkp,
      })
      .select("id, nama, tanggal, twk, tiu, tkp")
      .single();

    if (error) {
      setErrorMsg(`Gagal menyimpan skor: ${error.message}`);
    } else if (data) {
      setRecords((prev) => [...prev, data]);
      setForm({ nama: "", tanggal: todayStr, twk: "", tiu: "", tkp: "" });
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("tryout_records")
      .delete()
      .eq("id", id);
    if (!error) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const totalChartData = useMemo(
    () =>
      records.map((r) => ({
        ...r,
        total: r.twk + r.tiu + r.tkp,
        nab: KONFIG_JALUR[jalur].minTotal,
      })),
    [records, jalur],
  );

  const konfig = KONFIG_JALUR[jalur];
  const tiuNab = jalur === "umum" ? ATURAN_SKD_2026.TIU.nabUmum : konfig.minTiu;

  const softInputClass =
    "w-full px-3.5 py-2.5 text-xs font-bold rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <LineChartIcon className="w-6 h-6 text-[#6C5DD3]" />
          Analitik & Riwayat Tryout SKD
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Visualisasi tren kenaikan skor total maupun masing-masing subtes SKD
          2026.
        </p>
      </div>

      {/* Form Input Skor Cepat */}
      <form onSubmit={handleAdd} className="edu-card p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Catat Skor Tryout Baru
          </h2>
          <span className="text-[11px] font-bold text-[#6C5DD3] dark:text-indigo-400">
            {konfig.label} (NAB {konfig.minTotal})
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-bold">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              Nama Tryout
            </label>
            <input
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Misal: TO 1 Bimbel"
              className={softInputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              Tanggal
            </label>
            <input
              type="date"
              required
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
              className={softInputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              TWK (0–150)
            </label>
            <input
              type="number"
              required
              min={0}
              max={150}
              value={form.twk}
              onChange={(e) => setForm({ ...form, twk: e.target.value })}
              placeholder="65"
              className={softInputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              TIU (0–175)
            </label>
            <input
              type="number"
              required
              min={0}
              max={175}
              value={form.tiu}
              onChange={(e) => setForm({ ...form, tiu: e.target.value })}
              placeholder="80"
              className={softInputClass}
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
              TKP (0–225)
            </label>
            <input
              type="number"
              required
              min={0}
              max={225}
              value={form.tkp}
              onChange={(e) => setForm({ ...form, tkp: e.target.value })}
              placeholder="156"
              className={softInputClass}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-bold shadow-[0_8px_20px_-4px_rgba(108,93,211,0.45)] disabled:opacity-60 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? "Menyimpan..." : "Simpan Skor"}</span>
          </button>
        </div>
      </form>

      {/* Grafik Utama: Total SKD (Kurva Ganda Ungu + Mint seperti Edu-Center) */}
      <div className="edu-card p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Kurva Skor Keseluruhan (Total SKD)
            </h2>
            <p className="text-xs text-slate-400">
              Akumulasi TWK + TIU + TKP dari maksimal 550 poin
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#6C5DD3]" />
              Total Skor
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#2DD4BF]" />
              NAB ({konfig.minTotal})
            </span>
          </div>
        </div>

        {totalChartData.length === 0 ? (
          <div className="h-60 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 flex items-center justify-center text-xs font-bold text-slate-400">
            Belum ada skor tryout untuk ditampilkan
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={totalChartData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="tryoutTotalPurple"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#6C5DD3" stopOpacity={0.36} />
                    <stop offset="95%" stopColor="#6C5DD3" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient
                    id="tryoutNabMint"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#94a3b8"
                  strokeOpacity={0.2}
                />
                <XAxis
                  dataKey="nama"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <YAxis
                  domain={[0, 550]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "16px",
                    border: "none",
                    boxShadow: "0 10px 30px rgba(108,93,211,0.2)",
                    backgroundColor: "#1e1b4b",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="nab"
                  name="Batas NAB"
                  stroke="#2DD4BF"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#tryoutNabMint)"
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total SKD"
                  stroke="#6C5DD3"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#tryoutTotalPurple)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Grafik Per Materi SKD */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Grafik Per Subtes SKD
          </h2>
          <div className="flex md:hidden rounded-2xl bg-white dark:bg-[#141829] p-1 text-xs font-bold shadow-xs">
            {(["TWK", "TIU", "TKP"] as KategoriSKD[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                  activeTab === tab
                    ? "bg-[#6C5DD3] text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="md:hidden">
          {activeTab === "TWK" && (
            <SubtestAreaCard
              title="TWK"
              dataKey="twk"
              color="#10B981"
              gradId="mTwk"
              maxScore={150}
              nabScore={65}
              data={records}
            />
          )}
          {activeTab === "TIU" && (
            <SubtestAreaCard
              title="TIU"
              dataKey="tiu"
              color="#F59E0B"
              gradId="mTiu"
              maxScore={175}
              nabScore={tiuNab}
              data={records}
            />
          )}
          {activeTab === "TKP" && (
            <SubtestAreaCard
              title="TKP"
              dataKey="tkp"
              color="#6C5DD3"
              gradId="mTkp"
              maxScore={225}
              nabScore={156}
              data={records}
            />
          )}
        </div>

        <div className="hidden md:grid md:grid-cols-3 gap-5">
          <SubtestAreaCard
            title="TWK"
            dataKey="twk"
            color="#10B981"
            gradId="dTwk"
            maxScore={150}
            nabScore={65}
            data={records}
          />
          <SubtestAreaCard
            title="TIU"
            dataKey="tiu"
            color="#F59E0B"
            gradId="dTiu"
            maxScore={175}
            nabScore={tiuNab}
            data={records}
          />
          <SubtestAreaCard
            title="TKP"
            dataKey="tkp"
            color="#6C5DD3"
            gradId="dTkp"
            maxScore={225}
            nabScore={156}
            data={records}
          />
        </div>
      </div>

      {/* Riwayat Skor */}
      <div className="edu-card p-5 md:p-6">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-4">
          Riwayat Skor Tryout ({records.length})
        </h2>

        {records.length === 0 ? (
          <div className="rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 py-8 text-center text-xs font-bold text-slate-400">
            Belum ada riwayat skor tercatat.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {[...records].reverse().map((r) => {
                const evalRes = cekKelulusanPG(r.twk, r.tiu, r.tkp, jalur);
                return (
                  <div
                    key={r.id}
                    className="p-4 rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/70 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-extrabold text-sm text-slate-900 dark:text-white">
                          {r.nama}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {r.tanggal}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            evalRes.lulus
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                              : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                          }`}
                        >
                          {evalRes.lulus ? "LOLOS PG" : "BELUM PG"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id)}
                          className="p-1.5 rounded-xl bg-white dark:bg-[#141829] text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200/60 dark:border-white/5 text-center text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          TWK
                        </span>
                        <b>{r.twk}</b>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          TIU
                        </span>
                        <b>{r.tiu}</b>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          TKP
                        </span>
                        <b>{r.tkp}</b>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#6C5DD3] dark:text-indigo-300 block">
                          Total
                        </span>
                        <b className="text-[#6C5DD3] dark:text-indigo-300">
                          {evalRes.total}
                        </b>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-500 dark:text-slate-400 font-extrabold">
                    <th className="py-3 px-4 rounded-l-2xl">Tanggal</th>
                    <th className="py-3 px-4">Tryout</th>
                    <th className="py-3 px-4">TWK</th>
                    <th className="py-3 px-4">TIU</th>
                    <th className="py-3 px-4">TKP</th>
                    <th className="py-3 px-4">Total SKD</th>
                    <th className="py-3 px-4">Status PG</th>
                    <th className="py-3 px-4 text-right rounded-r-2xl">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {[...records].reverse().map((r) => {
                    const evalRes = cekKelulusanPG(r.twk, r.tiu, r.tkp, jalur);
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-[#F4F5FC]/60 dark:hover:bg-[#1C2136]/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 text-slate-400 font-medium">
                          {r.tanggal}
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-slate-900 dark:text-white">
                          {r.nama}
                        </td>
                        <td className="py-3.5 px-4 font-bold">{r.twk}</td>
                        <td className="py-3.5 px-4 font-bold">{r.tiu}</td>
                        <td className="py-3.5 px-4 font-bold">{r.tkp}</td>
                        <td className="py-3.5 px-4 font-extrabold text-sm text-[#6C5DD3] dark:text-indigo-300">
                          {evalRes.total}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                              evalRes.lulus
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                            }`}
                          >
                            {evalRes.lulus ? "LOLOS PG" : "BELUM PG"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(r.id)}
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                            title="Hapus skor"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
