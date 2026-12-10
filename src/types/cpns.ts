export type JalurFormasi = "umum" | "cumlaude" | "disabilitas" | "papua";

export type KategoriSKD = "TWK" | "TIU" | "TKP";

export type StatusMateri = "belum" | "proses" | "paham";

export interface MateriItem {
  id: string;
  kategori: KategoriSKD | "SKB";
  grup?: string; // Khusus TIU: Verbal, Numerik, Figural
  judul: string;
  deskripsi: string;
  badge?: "BARU" | "UPDATE";
  status: StatusMateri;
}

export interface TryoutRecord {
  id: string;
  nama: string;
  tanggal: string; // format YYYY-MM-DD
  twk: number;
  tiu: number;
  tkp: number;
}

export interface ScheduleEvent {
  id: string;
  judul: string;
  tanggal: string; // format YYYY-MM-DD
  jam: string;
  kategori: "materi" | "drill" | "tryout" | "istirahat";
  selesai: boolean;
  alarm_aktif?: boolean;
}

export interface QuickNote {
  id: string;
  judul: string;
  isi: string;
  warna: "yellow" | "blue" | "green" | "rose" | "purple";
  updatedAt: string;
}
