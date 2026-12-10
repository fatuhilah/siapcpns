"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Sparkles,
  User,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const supabase = createClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const cleanUsername = username.trim().toLowerCase();
    const internalEmail = `${cleanUsername}@cpns.local`;

    const { data: authData, error: authErr } =
      await supabase.auth.signInWithPassword({
        email: internalEmail,
        password,
      });

    if (authErr || !authData.user) {
      setError("Username atau password salah. Cek kembali akun lo.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .single();

    if (profileError) {
      setError(`Gagal memuat profil: ${profileError.message}`);
      setLoading(false);
      return;
    }

    if (profile?.role === "admin") {
      window.location.href = "/admin";
    } else {
      window.location.href = "/";
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5FC] dark:bg-[#0B0E1A] flex items-center justify-center p-4 md:p-6 relative overflow-hidden transition-colors">
      {/* Ornamen Cahaya Background */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#6C5DD3]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-teal-400/15 blur-3xl" />

      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-4xl edu-card overflow-hidden grid grid-cols-1 md:grid-cols-12 z-10">
        {/* Panel Kiri: Branding Ungu Gradasi ala Edu-Center */}
        <div className="md:col-span-6 bg-gradient-to-br from-[#7459D9] via-[#6554D1] to-[#503EC2] text-white p-7 md:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute bottom-6 -left-10 w-32 h-32 rounded-full bg-fuchsia-400/20 blur-2xl" />

          <div className="flex items-center gap-3 z-10">
            <div className="w-10 h-10 rounded-full bg-white text-[#6554D1] flex items-center justify-center shadow-md">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="font-extrabold text-base tracking-tight leading-none">
                CPNS-Center
              </p>
              <p className="text-[11px] text-indigo-100/80 mt-1">
                Study Monitoring 2026
              </p>
            </div>
          </div>

          {/* Ilustrasi Tengah (Tampil penuh di Laptop, ringkas di HP) */}
          <div className="my-6 md:my-8 flex flex-col items-center text-center z-10">
            <svg
              viewBox="0 0 200 170"
              className="w-36 h-32 md:w-48 md:h-40 drop-shadow-lg"
            >
              <circle cx="100" cy="90" r="64" fill="rgba(255,255,255,0.12)" />
              <circle cx="42" cy="44" r="7" fill="#FBBF24" />
              <circle cx="162" cy="52" r="5.5" fill="#34D399" />
              <circle cx="155" cy="136" r="8" fill="#F472B6" />
              <rect
                x="46"
                y="118"
                width="108"
                height="18"
                rx="6"
                fill="#312E81"
              />
              <rect
                x="52"
                y="122"
                width="96"
                height="10"
                rx="3"
                fill="#F8FAFC"
              />
              <rect
                x="54"
                y="100"
                width="94"
                height="18"
                rx="6"
                fill="#2DD4BF"
              />
              <rect
                x="60"
                y="104"
                width="82"
                height="10"
                rx="3"
                fill="#F8FAFC"
              />
              <rect
                x="62"
                y="82"
                width="80"
                height="18"
                rx="6"
                fill="#FB7185"
              />
              <rect
                x="68"
                y="86"
                width="68"
                height="10"
                rx="3"
                fill="#F8FAFC"
              />
              <polygon points="102,38 146,56 102,74 58,56" fill="#1E1B4B" />
              <path
                d="M78,64 L78,79 C78,84 126,84 126,79 L126,64"
                fill="#3730A3"
              />
              <line
                x1="140"
                y1="58"
                x2="140"
                y2="82"
                stroke="#FBBF24"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx="140" cy="84" r="4.5" fill="#FBBF24" />
            </svg>

            <h2 className="text-lg md:text-xl font-extrabold mt-3 leading-snug">
              Pantau Progres SKD & SKB Lebih Terukur
            </h2>
            <p className="text-xs text-indigo-100/85 mt-1.5 max-w-xs leading-relaxed">
              Checklist kisi-kisi Kepmenpan RB No. 674/2026, grafik analitik
              tryout, dan alarm jadwal belajar.
            </p>
          </div>

          <div className="hidden md:flex items-center gap-2 text-[11px] font-semibold text-indigo-100/90 bg-white/10 backdrop-blur-xs px-3.5 py-2 rounded-2xl border border-white/15 w-fit z-10">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>NAB Umum: TWK 65 • TIU 80 • TKP 156</span>
          </div>
        </div>

        {/* Panel Kanan: Form Login */}
        <div className="md:col-span-6 p-6 sm:p-8 md:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-[#6C5DD3] dark:text-indigo-300 text-[11px] font-extrabold mb-2">
              Selamat Datang Kembali
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Masuk ke Akunmu
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Gunakan username & password yang sudah terdaftar.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 text-xs font-bold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="misal: admin"
                  className="w-full pl-11 pr-4 py-3 text-xs font-bold rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-11 py-3 text-xs font-bold rounded-2xl bg-[#F4F5FC] dark:bg-[#1C2136] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6C5DD3]"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 mt-2 rounded-2xl bg-[#6C5DD3] hover:bg-[#5a4bbf] text-white text-xs font-extrabold shadow-[0_10px_24px_-6px_rgba(108,93,211,0.55)] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "Memproses..." : "Masuk Dashboard"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
