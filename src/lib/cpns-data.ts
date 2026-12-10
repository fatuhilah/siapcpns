import { JalurFormasi, MateriItem } from "@/types/cpns";

export const ATURAN_SKD_2026 = {
  TWK: { jumlahSoal: 30, nabUmum: 65, maks: 150 },
  TIU: { jumlahSoal: 35, nabUmum: 80, maks: 175 },
  TKP: { jumlahSoal: 45, nabUmum: 156, maks: 225 },
  TOTAL: { jumlahSoal: 110, nabUmum: 301, maks: 550 },
};

export const KONFIG_JALUR: Record<
  JalurFormasi,
  { label: string; durasiMenit: number; minTotal: number; minTiu: number }
> = {
  umum: { label: "Jalur Umum", durasiMenit: 100, minTotal: 301, minTiu: 80 },
  cumlaude: {
    label: "Cumlaude (Lulusan Terbaik)",
    durasiMenit: 100,
    minTotal: 311,
    minTiu: 85,
  },
  disabilitas: {
    label: "Penyandang Disabilitas",
    durasiMenit: 130,
    minTotal: 286,
    minTiu: 60,
  },
  papua: {
    label: "Putra/Putri Papua",
    durasiMenit: 100,
    minTotal: 286,
    minTiu: 60,
  },
};

export function cekKelulusanPG(
  twk: number,
  tiu: number,
  tkp: number,
  jalur: JalurFormasi = "umum",
) {
  const total = twk + tiu + tkp;
  if (jalur === "umum") {
    const lulusTwk = twk >= ATURAN_SKD_2026.TWK.nabUmum;
    const lulusTiu = tiu >= ATURAN_SKD_2026.TIU.nabUmum;
    const lulusTkp = tkp >= ATURAN_SKD_2026.TKP.nabUmum;
    return {
      total,
      lulus: lulusTwk && lulusTiu && lulusTkp,
      detail: { lulusTwk, lulusTiu, lulusTkp },
    };
  }
  const config = KONFIG_JALUR[jalur];
  return {
    total,
    lulus: total >= config.minTotal && tiu >= config.minTiu,
    detail: {
      lulusTwk: true,
      lulusTiu: tiu >= config.minTiu,
      lulusTkp: true,
    },
  };
}

export const INITIAL_MATERI_SKD: MateriItem[] = [
  // TWK (5 Materi)
  {
    id: "twk-1",
    kategori: "TWK",
    judul: "Nasionalisme",
    deskripsi:
      "Cinta tanah air, kesadaran berbangsa, penghargaan keberagaman, dan persatuan.",
    status: "belum",
  },
  {
    id: "twk-2",
    kategori: "TWK",
    judul: "Integritas",
    deskripsi: "Kejujuran, tanggung jawab, konsistensi, dan keteguhan moral.",
    status: "belum",
  },
  {
    id: "twk-3",
    kategori: "TWK",
    judul: "Bela Negara",
    deskripsi:
      "Kesetiaan pada Pancasila, rela berkorban, dan peran sesuai peraturan.",
    status: "belum",
  },
  {
    id: "twk-4",
    kategori: "TWK",
    judul: "Empat Konsensus Kebangsaan",
    deskripsi: "Pancasila, UUD NRI Tahun 1945, NKRI, dan Bhinneka Tunggal Ika.",
    badge: "BARU",
    status: "belum",
  },
  {
    id: "twk-5",
    kategori: "TWK",
    judul: "Bahasa Indonesia",
    deskripsi:
      "Penggunaan bahasa Indonesia yang baik dan benar dalam memahami & mengevaluasi informasi.",
    status: "belum",
  },

  // TIU - Verbal (Analogi dihapus di 2026)
  {
    id: "tiu-1",
    kategori: "TIU",
    grup: "Verbal",
    judul: "Silogisme",
    deskripsi:
      "Menarik kesimpulan berdasarkan beberapa premis atau pernyataan.",
    status: "belum",
  },
  {
    id: "tiu-2",
    kategori: "TIU",
    grup: "Verbal",
    judul: "Penalaran Induktif",
    deskripsi:
      "Menemukan pola, hubungan, atau prinsip umum dari beberapa informasi.",
    status: "belum",
  },
  {
    id: "tiu-3",
    kategori: "TIU",
    grup: "Verbal",
    judul: "Analitis",
    deskripsi:
      "Menganalisis informasi kompleks dan menentukan keputusan berdasarkan syarat/batasan.",
    status: "belum",
  },

  // TIU - Numerik
  {
    id: "tiu-4",
    kategori: "TIU",
    grup: "Numerik",
    judul: "Berhitung",
    deskripsi: "Melakukan perhitungan sederhana secara cepat dan tepat.",
    status: "belum",
  },
  {
    id: "tiu-5",
    kategori: "TIU",
    grup: "Numerik",
    judul: "Deret Angka",
    deskripsi: "Menemukan pola hubungan dan urutan angka.",
    status: "belum",
  },
  {
    id: "tiu-6",
    kategori: "TIU",
    grup: "Numerik",
    judul: "Perbandingan Kuantitatif",
    deskripsi:
      "Membandingkan dua atau tiga data kuantitatif untuk menarik kesimpulan.",
    status: "belum",
  },
  {
    id: "tiu-7",
    kategori: "TIU",
    grup: "Numerik",
    judul: "Soal Cerita",
    deskripsi:
      "Menganalisis informasi dalam bentuk cerita menggunakan perhitungan kuantitatif.",
    status: "belum",
  },

  // TIU - Figural
  {
    id: "tiu-8",
    kategori: "TIU",
    grup: "Figural",
    judul: "Serial",
    deskripsi: "Menentukan pola atau urutan gambar berikutnya.",
    status: "belum",
  },
  {
    id: "tiu-9",
    kategori: "TIU",
    grup: "Figural",
    judul: "Analogi Figural",
    deskripsi:
      "Menemukan hubungan antara dua gambar dan menerapkannya pada gambar lain.",
    status: "belum",
  },
  {
    id: "tiu-10",
    kategori: "TIU",
    grup: "Figural",
    judul: "Penalaran Matriks",
    deskripsi:
      "Memahami pola gambar dalam susunan matriks untuk melengkapinya.",
    badge: "BARU",
    status: "belum",
  },

  // TKP (6 Materi)
  {
    id: "tkp-1",
    kategori: "TKP",
    judul: "Pelayanan Publik",
    deskripsi:
      "Sikap ramah, respons cepat, tanpa pamrih, dan peningkatan kualitas layanan.",
    status: "belum",
  },
  {
    id: "tkp-2",
    kategori: "TKP",
    judul: "Jejaring Kerja",
    deskripsi: "Membangun dan menjaga kolaborasi internal maupun eksternal.",
    status: "belum",
  },
  {
    id: "tkp-3",
    kategori: "TKP",
    judul: "Sosial Budaya",
    deskripsi: "Menghargai keberagaman dan membangun hubungan harmonis.",
    status: "belum",
  },
  {
    id: "tkp-4",
    kategori: "TKP",
    judul: "Adaptasi terhadap TIK",
    deskripsi:
      "Mengikuti perkembangan TIK, memanfaatkan secara bijak, dan mematuhi etika.",
    badge: "UPDATE",
    status: "belum",
  },
  {
    id: "tkp-5",
    kategori: "TKP",
    judul: "Profesionalisme",
    deskripsi: "Keahlian, akuntabilitas, integritas, dan komitmen kerja.",
    status: "belum",
  },
  {
    id: "tkp-6",
    kategori: "TKP",
    judul: "Anti Radikalisme",
    deskripsi:
      "Berpikir bijak, menolak kekerasan/pemaksaan kehendak, dan menjaga ideologi bangsa.",
    status: "belum",
  },
];
