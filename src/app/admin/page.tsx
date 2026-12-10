"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

interface UserProfile {
  id: string;
  username: string;
  full_name: string;
  role: "admin" | "user";
  jalur_formasi: string;
  created_at: string;
}

export default function AdminPage() {
  const supabase = createClient();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    username: "",
    password: "",
    role: "user",
    jalur_formasi: "umum",
  });

  const fetchUsers = async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "err",
          text: `Gagal memuat daftar user: ${data.error || res.statusText}`,
        });
      } else {
        setUsers(data.users || []);
      }
    } catch {
      setMessage({
        type: "err",
        text: "Gagal terhubung ke server saat memuat daftar user.",
      });
    }
    setLoadingList(false);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id ?? null);
    });
    fetchUsers();
  }, [supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: data.error || "Gagal menambah user" });
    } else {
      setMessage({
        type: "ok",
        text: `Akun @${form.username.toLowerCase()} berhasil dibuat!`,
      });
      setForm({
        full_name: "",
        username: "",
        password: "",
        role: "user",
        jalur_formasi: "umum",
      });
      setShowPassword(false);
      fetchUsers();
    }
    setSubmitting(false);
  };

  const handleDelete = async (user: UserProfile) => {
    const confirmed = window.confirm(
      `Yakin mau hapus akun "${user.full_name}" (@${user.username})? Semua progres belajar akun ini juga akan ikut terhapus.`,
    );
    if (!confirmed) return;

    setDeletingId(user.id);
    setMessage(null);

    const res = await fetch(
      `/api/admin/users?id=${encodeURIComponent(user.id)}`,
      {
        method: "DELETE",
      },
    );

    const data = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: data.error || "Gagal menghapus user" });
    } else {
      setMessage({
        type: "ok",
        text: `Akun @${user.username} berhasil dihapus.`,
      });
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    }
    setDeletingId(null);
  };

  const counts = useMemo(() => {
    const adminCount = users.filter((u) => u.role === "admin").length;
    return {
      total: users.length,
      peserta: users.length - adminCount,
      admin: adminCount,
    };
  }, [users]);

  const softInputClass =
    "w-full px-4 py-2.5 text-xs font-bold rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-[#6C5DD3]" />
          Panel Admin — Manajemen User
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Kelola akun peserta & administrator CPNS-Center 2026 cukup dengan
          username dan password.
        </p>
      </div>

      {/* 3 Mini KPI Cards */}
      <div className="grid grid-cols-3 gap-3 md:gap-5">
        <div className="edu-card p-4 md:p-5 flex items-center justify-between">
          <div>
            <p className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">
              {loadingList ? "..." : counts.total}
            </p>
            <p className="text-[11px] font-bold text-slate-400 mt-1">
              Total Akun
            </p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="edu-card p-4 md:p-5 flex items-center justify-between">
          <div>
            <p className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">
              {loadingList ? "..." : counts.peserta}
            </p>
            <p className="text-[11px] font-bold text-slate-400 mt-1">Peserta</p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
        </div>

        <div className="edu-card p-4 md:p-5 flex items-center justify-between">
          <div>
            <p className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">
              {loadingList ? "..." : counts.admin}
            </p>
            <p className="text-[11px] font-bold text-slate-400 mt-1">Admin</p>
          </div>
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kiri: Form Tambah User */}
        <div className="lg:col-span-5 edu-card p-5 md:p-6 h-fit">
          <h2 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <UserPlus className="w-4 h-4 text-[#6C5DD3]" />
            Tambah User Baru
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {message && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold ${
                  message.type === "ok"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                }`}
              >
                {message.text}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                placeholder="Misal: Budi Santoso"
                className={softInputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                Username (tanpa spasi)
              </label>
              <input
                type="text"
                required
                autoCapitalize="none"
                value={form.username}
                onChange={(e) =>
                  setForm({
                    ...form,
                    username: e.target.value.replace(/\s+/g, ""),
                  })
                }
                placeholder="misal: budi2026"
                className={softInputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                Password Awal (min. 6 karakter)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="Minimal 6 karakter"
                  className={`${softInputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Lihat password"
                  }
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#6C5DD3] dark:hover:text-indigo-300 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  Role Akun
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className={softInputClass}
                >
                  <option value="user">Peserta (User)</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  Jalur Formasi
                </label>
                <select
                  value={form.jalur_formasi}
                  onChange={(e) =>
                    setForm({ ...form, jalur_formasi: e.target.value })
                  }
                  className={softInputClass}
                >
                  <option value="umum">Umum</option>
                  <option value="cumlaude">Cumlaude</option>
                  <option value="disabilitas">Disabilitas</option>
                  <option value="papua">Putra/i Papua</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 mt-1 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-extrabold shadow-[0_8px_20px_-4px_rgba(108,93,211,0.5)] flex items-center justify-center gap-2 disabled:opacity-60 transition-all cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? "Menyimpan..." : "+ Buat Akun User"}</span>
            </button>
          </form>
        </div>

        {/* Kanan: Daftar User Terdaftar */}
        <div className="lg:col-span-7 edu-card p-5 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#6C5DD3]" />
              Daftar Akun Terdaftar
            </h2>
            <span className="px-3 py-1 rounded-full bg-[#F4F5FC] dark:bg-[#1C2136] text-[11px] font-extrabold text-[#6C5DD3] dark:text-indigo-300">
              {users.length} User
            </span>
          </div>

          {loadingList ? (
            <p className="text-xs font-bold text-slate-400 py-10 text-center">
              Memuat data user...
            </p>
          ) : users.length === 0 ? (
            <div className="rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136]/60 py-10 text-center text-xs font-bold text-slate-400">
              Belum ada user terdaftar.
            </div>
          ) : (
            <div className="space-y-3">
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                const initials = (u.full_name || u.username || "CP")
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                return (
                  <div
                    key={u.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F4F5FC]/85 dark:bg-[#1C2136]/60 hover:bg-[#ECEEFE] dark:hover:bg-[#1C2136] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl font-extrabold text-xs text-white flex items-center justify-center shrink-0 shadow-xs ${
                          u.role === "admin"
                            ? "bg-gradient-to-tr from-[#6C5DD3] to-fuchsia-500"
                            : "bg-gradient-to-tr from-emerald-500 to-teal-400"
                        }`}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2 truncate">
                          <span className="truncate">
                            {u.full_name || "Tanpa Nama"}
                          </span>
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/25 text-amber-700 dark:text-amber-300 shrink-0">
                              Anda
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-400 truncate">
                          @{u.username}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-white dark:bg-[#141829] text-slate-600 dark:text-slate-300 capitalize">
                        {u.jalur_formasi}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                          u.role === "admin"
                            ? "bg-[#6C5DD3]/15 text-[#6C5DD3] dark:text-indigo-300"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                        }`}
                      >
                        {u.role}
                      </span>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          disabled={deletingId === u.id}
                          title={`Hapus @${u.username}`}
                          className="p-2 rounded-xl bg-white dark:bg-[#141829] text-rose-500 hover:bg-rose-500 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {deletingId === u.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
