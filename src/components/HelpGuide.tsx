import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  BookOpen,
  LayoutDashboard,
  CheckSquare,
  Target,
  Database,
  TrendingDown,
  MapPin,
  Wrench,
  QrCode,
  ArrowLeftRight,
  ClipboardCheck,
  Layers,
  SlidersHorizontal,
  MessageSquareWarning,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Lightbulb,
  ChevronDown,
  Clock,
  Printer,
  RotateCcw,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { AppTheme } from '../types';
import { CulturalMotifIcon } from './BatikBackground';

type GuideNavTarget =
  | 'dashboard'
  | 'tasks'
  | 'milestones'
  | 'fixed-assets'
  | 'fixed-assets-depreciation'
  | 'fixed-assets-locations'
  | 'fixed-assets-maintenance'
  | 'fixed-assets-tagging'
  | 'fixed-assets-mutation'
  | 'fixed-assets-opname'
  | 'animals'
  | 'cctv'
  | 'museum'
  | 'whitelist';

interface GuideStep {
  title: string;
  detail: string;
  cue?: string;
}

interface GuideFaq {
  q: string;
  a: string;
}

interface GuideSection {
  id: string;
  title: string;
  shortTitle: string;
  category: 'Eksekutif' | 'Aset Tetap' | 'Lapangan' | 'Aset Khusus' | 'Pengaturan';
  readTime: string;
  summary: string;
  targetTab?: GuideNavTarget;
  targetLabel?: string;
  iconKey:
    | 'dashboard'
    | 'tasks'
    | 'milestones'
    | 'fixed-assets'
    | 'depreciation'
    | 'locations'
    | 'maintenance'
    | 'tagging'
    | 'mutation'
    | 'opname'
    | 'special'
    | 'settings'
    | 'guest';
  highlights: string[];
  steps: GuideStep[];
  tips: string[];
  faqs: GuideFaq[];
}

const READ_STORAGE_KEY = 'tmii_help_read_sections_v1';

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'dashboard',
    title: 'Dashboard & Analitik Eksekutif',
    shortTitle: 'Dashboard',
    category: 'Eksekutif',
    readTime: '3 mnt',
    summary:
      'Ringkasan kondisi portofolio aset tetap dan progres tugas operasional secara real-time dengan filter silang (cross-filtering) interaktif.',
    targetTab: 'dashboard',
    targetLabel: 'Buka Dashboard',
    iconKey: 'dashboard',
    highlights: [
      '4 filter slicer interaktif: Status Portofolio (A–D), Kelas Aset, Kepemilikan, dan Status Tagging.',
      '4 kartu KPI utama: Total Aset Tetap & Nilai Buku, Rasio Tagging QR, Aset Idle (Status D), dan Tugas Aktif.',
      'Matriks Portofolio (diagram donat interaktif), Pipeline Disposal, dan panel Perlu Keputusan Direksi.',
      'Tab Analitik untuk melihat distribusi 8 kelas aset, kepemilikan, dan tren perolehan tahunan.'
    ],
    steps: [
      {
        title: 'Gunakan Filter Slicer di Bagian Atas',
        detail:
          'Pilih kombinasi Status Portofolio, Kelas Aset, Kepemilikan, atau Status Tagging pada deretan tombol pill di bawah judul Dashboard. Semua kartu KPI, grafik donat, pipeline disposal, dan daftar keputusan otomatis ikut berubah sesuai filter.',
        cue: 'Baris Filter: Portofolio · Kelas Aset · Kepemilikan · Tagging'
      },
      {
        title: 'Baca 4 Kartu KPI Utama',
        detail:
          'Klik kartu Total Aset Tetap untuk langsung menuju database, Rasio Tagging QR untuk membuka halaman cetak QR, Evaluasi / Idle (Status D) untuk memfilter aset idle, atau Tugas Aktif untuk membuka papan tugas.',
        cue: 'Klik kartu untuk navigasi cepat'
      },
      {
        title: 'Klik Segmen pada Matriks Portofolio',
        detail:
          'Pilih salah satu Status A, B, C, atau D pada daftar legenda di samping diagram donat untuk langsung melakukan filter silang. Klik tombol Semua atau Reset untuk mengembalikan tampilan penuh.',
        cue: 'Status A–D interaktif'
      },
      {
        title: 'Pantau Pipeline Disposal & Keputusan Direksi',
        detail:
          'Cek panel Perlu Keputusan Direksi untuk memantau aset idle >12 bulan, paket usulan penghapusbukuan, dan tugas melewati tenggat (overdue). Pantau juga tahapan disposal dari Usulan hingga Sudah Hapus Buku (Arsip).',
        cue: 'Panel Kanan & Bawah Overview'
      },
      {
        title: 'Beralih ke Tab Analitik',
        detail:
          'Klik tab Analitik atau tombol Analitik Kelas untuk meninjau grafik perolehan tahunan, perbandingan jumlah unit vs nilai buku per kelas aset, serta ringkasan kepemilikan dan tugas.',
        cue: 'Toggle: Overview / Analitik'
      }
    ],
    tips: [
      'Gunakan tombol Reset di kanan baris filter untuk mengosongkan semua slicer dalam satu klik.',
      'Persentase kondisi baik dan nilai buku dihitung otomatis dari data aktual database aset tetap.'
    ],
    faqs: [
      {
        q: 'Apa yang dimaksud dengan Zombie Asset (Rp0/Rp1)?',
        a: 'Aset tetap yang masih tercatat di database namun memiliki nilai perolehan Rp0 atau Rp1 sehingga perlu direview untuk revaluasi, koreksi data, atau usulan penghapusbukuan.'
      },
      {
        q: 'Mengapa modul Satwa, CCTV, dan Koleksi tidak tampil di Dashboard?',
        a: 'Dashboard difokuskan penuh pada pemantauan Aset Tetap dan Task Management. Modul aset khusus tetap tersedia lengkap lewat menu navigasi atas.'
      }
    ]
  },
  {
    id: 'tasks',
    title: 'Tugas & Board (Task Management)',
    shortTitle: 'Tugas & Board',
    category: 'Eksekutif',
    readTime: '3 mnt',
    summary:
      'Kelola penugasan tim harian, pantau progres dari Belum Dimulai hingga Selesai, serta tindak lanjuti tiket laporan kerusakan dari lapangan.',
    targetTab: 'tasks',
    targetLabel: 'Buka Tugas & Board',
    iconKey: 'tasks',
    highlights: [
      'Papan status tugas (Belum Dimulai, Sedang Berjalan, Selesai, Ditunda) dengan prioritas Rendah hingga Urgent.',
      'Penetapan penanggung jawab (PIC), tanggal mulai, tenggat waktu, dan kategori aset terkait.',
      'Integrasi tiket masuk dari Portal Pelaporan Tamu lengkap dengan nomor tiket, lokasi, dan foto.'
    ],
    steps: [
      {
        title: 'Tambahkan Tugas Baru',
        detail:
          'Klik tombol tambah tugas, isi judul, deskripsi, kategori (Umum, Fixed Asset, Satwa, CCTV, MEP, atau Museum), PIC, prioritas, serta tenggat waktu.',
        cue: 'Tombol: Tambah Tugas'
      },
      {
        title: 'Perbarui Status Pengerjaan',
        detail:
          'Ubah status tugas seiring progres di lapangan. Perubahan status ke Selesai akan langsung memperbarui persentase penyelesaian pada kartu KPI Tugas Aktif di Dashboard.',
        cue: 'Status: Belum Dimulai → Sedang Berjalan → Selesai'
      },
      {
        title: 'Tindak Lanjuti Laporan Masuk',
        detail:
          'Tiket kerusakan atau inspeksi yang dikirim dari unit/lapangan akan otomatis muncul dengan atribut pelapor, kode/nama aset, lokasi, dan lampiran foto jika tersedia.',
        cue: 'Sumber: Laporan Tamu / Internal'
      }
    ],
    tips: [
      'Selalu isi tenggat waktu agar sistem bisa mendeteksi tugas yang overdue di panel Perlu Keputusan Direksi.',
      'Lampirkan tautan Google Drive bila tugas memiliki dokumen pendukung atau foto berita acara.'
    ],
    faqs: [
      {
        q: 'Siapa saja yang boleh menghapus atau mengedit tugas?',
        a: 'Pengguna terdaftar dapat menambahkan tugas, sedangkan pengelolaan penuh dan penghapusan mengikuti hak akses admin sistem.'
      }
    ]
  },
  {
    id: 'milestones',
    title: 'Milestones & Kematangan Aset',
    shortTitle: 'Milestones',
    category: 'Eksekutif',
    readTime: '3 mnt',
    summary:
      'Pantau posisi kematangan manajemen aset TMII berdasarkan skala 0–5 (IAM & InJourney) dan Roadmap Strategis 2027–2029.',
    targetTab: 'milestones',
    targetLabel: 'Buka Milestones',
    iconKey: 'milestones',
    highlights: [
      'Evaluasi otomatis skala kematangan Tingkat 0 (Belum Sadar) hingga Tingkat 5 (Unggul).',
      'Roadmap 22 inisiatif strategis 2027–2029 dengan target bertahap Level 1 → 2 → 3 → 4.',
      'Ringkasan progres otomatis, kesimpulan eksekutif dinamis, dan fitur Export CSV.'
    ],
    steps: [
      {
        title: 'Tinjau Ringkasan Skor & Kesimpulan Otomatis',
        detail:
          'Lihat total inisiatif, jumlah selesai, berjalan, dan rata-rata persentase progres. Kartu tingkat kematangan otomatis menyesuaikan saat progres inisiatif berubah.',
        cue: 'Ringkasan Skor IAM 0–5'
      },
      {
        title: 'Perbarui Status & Progres Inisiatif',
        detail:
          'Admin dapat mengklik inisiatif pada tabel roadmap untuk memperbarui status, persentase progres, PIC, atau menambahkan catatan capaian.',
        cue: 'Edit Inisiatif (Admin)'
      },
      {
        title: 'Ekspor Laporan Roadmap',
        detail:
          'Gunakan tombol Export CSV di halaman Milestones untuk mengunduh rekap roadmap dan capaian kematangan guna bahan rapat manajemen.',
        cue: 'Tombol: Export CSV'
      }
    ],
    tips: [
      'Poin Maintenance memang tidak dimasukkan ke peta jalan ini karena berada di ranah Technical & Facility.',
      'Pastikan perubahan disimpan agar tersinkronisasi untuk seluruh pengguna yang login.'
    ],
    faqs: [
      {
        q: 'Apakah target level tahunan bisa dilihat bersamaan dengan progres aktual?',
        a: 'Ya, indikator membandingkan posisi saat ini terhadap target akhir 2026 (Level 1), 2027 (Level 2), 2028 (Level 3), dan 2029 (Level 4).'
      }
    ]
  },
  {
    id: 'fixed-assets',
    title: 'Database Aset Tetap',
    shortTitle: 'Database Aset',
    category: 'Aset Tetap',
    readTime: '5 mnt',
    summary:
      'Pusat data induk seluruh aset tetap TMII lengkap dengan klasifikasi wajib, filter per kolom, pengaturan kolom tabel, generator kode otomatis, dan ekspor Excel/CSV.',
    targetTab: 'fixed-assets',
    targetLabel: 'Buka Database Aset',
    iconKey: 'fixed-assets',
    highlights: [
      'Form tambah/edit dilengkapi kolom wajib Status Portofolio (A/B/C/D) & 8 Kelas Aset baku.',
      'Ringkasan otomatis (Auto-Sum Bar) menampilkan Unit Terfilter, Total Nilai Perolehan, Total Nilai Buku, dan jumlah A/B/C/D.',
      'Filter per kolom (Kode, Nama, Portofolio, Kelas, Kepemilikan, Lokasi, PIC, Kondisi, Tagging, Tahun, Status) + Reset 1 klik.',
      'Atur Kolom tersimpan otomatis di browser, dengan kolom Kode Aset & Nama Barang menempel di kiri serta Aksi di kanan.',
      'Generator Kode Aset Massal terstandarisasi termasuk entitas Kode 1: LVA (Low Value Assets).'
    ],
    steps: [
      {
        title: 'Registrasi Aset Tetap Baru atau LVA',
        detail:
          'Klik tombol Tambah Aset. Pilih Klasifikasi (Aset / LVA) — jika memilih LVA, entitas kepemilikan Kode 1 akan ikut sinkron otomatis. Pastikan mengisi Status Portofolio (A/B/C/D) dan Kelas Aset baku sebelum menyimpan.',
        cue: 'Tombol: Tambah Aset'
      },
      {
        title: 'Isi Lokasi Induk & Detail Ruangan',
        detail:
          'Saat memilih Lokasi Induk, daftar Detail Ruangan turunan (jika sudah dikonfigurasi di Pengaturan) akan otomatis muncul sehingga posisi aset tercatat akurat hingga level ruangan.',
        cue: 'Hierarki: Area → Lokasi → Ruangan'
      },
      {
        title: 'Gunakan Filter Kolom & Auto-Sum Bar',
        detail:
          'Buka tombol Filter Kolom untuk menyaring data secara spesifik per atribut. Perhatikan baris ringkasan di atas tabel yang otomatis menjumlahkan unit, nilai perolehan, nilai buku, serta distribusi Status A–D sesuai hasil filter.',
        cue: 'Tombol: Filter Kolom · Reset Filter'
      },
      {
        title: 'Sesuaikan Tampilan dengan Atur Kolom',
        detail:
          'Klik Atur Kolom untuk mencentang kolom mana saja yang ingin ditampilkan atau disembunyikan. Pilihan tersimpan otomatis sehingga tampilan kerja Anda tetap rapi saat dibuka kembali.',
        cue: 'Tombol: Atur Kolom'
      },
      {
        title: 'Jalankan Generator Kode Massal (Admin)',
        detail:
          'Untuk menyeragamkan kode aset yang masih kosong atau non-standar, buka Generator Kode. Pilih mode pembaruan, cek pratinjau kode baru, lalu klik Terapkan Kode ke Database untuk pembaruan massal otomatis.',
        cue: 'Tombol: Generator Kode'
      },
      {
        title: 'Ekspor Data Sesuai Filter',
        detail:
          'Klik Export CSV lalu pilih "Kolom Tampil Saja" atau "Semua Kolom", atau klik Ekspor Excel untuk mengunduh laporan persis mengikuti data yang sedang tersaring.',
        cue: 'Export CSV / Ekspor Excel'
      }
    ],
    tips: [
      'Aset berstatus D (Evaluasi / Idle) dapat diisi Tanggal Mulai Idle agar sistem otomatis menandai unit >12 bulan di Dashboard.',
      'Centang "Sudah Ter-tag QR Fisik di Lapangan" setelah label QR benar-benar ditempel pada fisik aset.'
    ],
    faqs: [
      {
        q: 'Apa itu LVA pada Kode 1 Kepemilikan?',
        a: 'Low Value Assets adalah pembelian aset di bawah threshold kapitalisasi oleh PT Bhumi Visatanda Indonesia atau PT TWC yang secara fungsi tetap dikelola sebagai aset kawasan.'
      },
      {
        q: 'Apakah mengubah kolom yang tampil ikut memengaruhi ekspor CSV?',
        a: 'Saat memilih opsi "Kolom Tampil Saja", CSV hanya memuat kolom yang sedang aktif dicentang. Pilih "Semua Kolom" jika butuh data lengkap.'
      }
    ]
  },
  {
    id: 'depreciation',
    title: 'Depresiasi & Nilai Buku',
    shortTitle: 'Depresiasi',
    category: 'Aset Tetap',
    readTime: '3 mnt',
    summary:
      'Hitung penyusutan bulanan, akumulasi depresiasi, dan nilai buku bersih (Net Book Value) setiap aset tetap secara otomatis.',
    targetTab: 'fixed-assets-depreciation',
    targetLabel: 'Buka Depresiasi',
    iconKey: 'depreciation',
    highlights: [
      'Mendukung metode Garis Lurus, Saldo Menurun, dan Tidak Disusutkan (misalnya Tanah).',
      'Konfigurasi masa manfaat, kelompok pajak, dan nilai residu (salvage value).',
      'Jadwal depresiasi bulanan/tahunan per aset yang langsung terhubung ke Dashboard.'
    ],
    steps: [
      {
        title: 'Periksa Kelengkapan Parameter Penyusutan',
        detail:
          'Pastikan setiap aset memiliki Tanggal Perolehan, Nilai Perolehan, Masa Manfaat, dan Metode Depresiasi yang benar agar perhitungan nilai buku akurat.',
        cue: 'Kolom: Nilai Perolehan & Masa Manfaat'
      },
      {
        title: 'Pilih Periode & Tinjau Tabel Depresiasi',
        detail:
          'Gunakan filter periode bulan/tahun, lokasi, atau kategori untuk melihat beban penyusutan berjalan dan sisa nilai buku portofolio.',
        cue: 'Filter Bulan / Tahun'
      },
      {
        title: 'Buka Jadwal Penyusutan Rinci',
        detail:
          'Klik aset tertentu untuk melihat tabel proyeksi penyusutan dari awal perolehan hingga akhir masa manfaat.',
        cue: 'Modal Jadwal Depresiasi'
      }
    ],
    tips: [
      'Gunakan metode "Tidak Disusutkan" untuk kelas aset Tanah atau aset tertentu yang memang tidak disusutkan secara akuntansi.',
      'Aset yang sudah habis masa manfaatnya tetap tercatat dalam database sebagai aset operasional atau kandidat evaluasi.'
    ],
    faqs: [
      {
        q: 'Dari mana angka NB (Nilai Buku) di kartu KPI Dashboard diambil?',
        a: 'Dihitung otomatis dari perhitungan depresiasi berjalan pada modul Depresiasi hingga bulan saat ini.'
      }
    ]
  },
  {
    id: 'locations',
    title: 'Peta Sebaran & Lokasi',
    shortTitle: 'Peta Sebaran',
    category: 'Lapangan',
    readTime: '2 mnt',
    summary:
      'Visualisasi sebaran lokasi aset tetap di seluruh kawasan Taman Mini Indonesia Indah melalui peta digital interaktif.',
    targetTab: 'fixed-assets-locations',
    targetLabel: 'Buka Peta Sebaran',
    iconKey: 'locations',
    highlights: [
      'Peta interaktif kawasan TMII dengan penanda titik lokasi induk.',
      'Rangkuman jumlah unit aset tetap per zona/lokasi.',
      'Pencarian cepat titik gedung, anjungan, atau ruangan.'
    ],
    steps: [
      {
        title: 'Telusuri Titik Lokasi pada Peta',
        detail:
          'Perbesar atau geser peta untuk melihat sebaran titik lokasi aset di kawasan TMII. Klik penanda lokasi untuk melihat daftar ringkas aset yang berada di titik tersebut.',
        cue: 'Zoom & Klik Pin Lokasi'
      },
      {
        title: 'Gunakan Pencarian Lokasi',
        detail:
          'Ketik nama gedung, anjungan, atau kode lokasi untuk langsung menyorot posisi titik lokasi di peta.',
        cue: 'Kolom Pencarian'
      }
    ],
    tips: [
      'Pastikan koordinat titik lokasi induk sudah dilengkapi di menu Pengaturan → Manajemen Lokasi agar pin tampil tepat di peta.'
    ],
    faqs: [
      {
        q: 'Bagaimana cara menambah titik ruangan di dalam satu gedung?',
        a: 'Buka Pengaturan → tab Lokasi → pilih "Detail Ruangan — Turunan Lokasi", lalu pilih Lokasi Induk dan tambahkan nama ruangannya.'
      }
    ]
  },
  {
    id: 'maintenance',
    title: 'Pemeliharaan Aset (Maintenance)',
    shortTitle: 'Maintenance',
    category: 'Lapangan',
    readTime: '2 mnt',
    summary:
      'Catat jadwal pemeliharaan berkala, tanggal servis terakhir, jadwal berikutnya, dan status perbaikan teknis aset tetap.',
    targetTab: 'fixed-assets-maintenance',
    targetLabel: 'Buka Maintenance',
    iconKey: 'maintenance',
    highlights: [
      'Pemantauan aset yang sedang dalam perbaikan atau mendekati jadwal servis.',
      'Pencatatan tanggal maintenance terakhir dan jadwal perawatan berikutnya.',
      'Catatan riwayat teknis tersimpan langsung pada profil aset.'
    ],
    steps: [
      {
        title: 'Cari Aset yang Memerlukan Perawatan',
        detail:
          'Filter daftar aset berdasarkan kondisi atau status Diperbaiki untuk memprioritaskan unit yang butuh tindakan teknis segera.',
        cue: 'Filter Kondisi / Status'
      },
      {
        title: 'Perbarui Tanggal & Catatan Servis',
        detail:
          'Isi tanggal servis terakhir, tentukan jadwal servis berikutnya, lalu simpan catatan pekerjaan perawatan yang telah dilakukan.',
        cue: 'Simpan Riwayat Maintenance'
      }
    ],
    tips: [
      'Jangan lupa mengembalikan status aset menjadi Aktif dan kondisi Baik setelah perbaikan dinyatakan selesai.'
    ],
    faqs: []
  },
  {
    id: 'tagging',
    title: 'Cetak Tagging & Label QR',
    shortTitle: 'Cetak Tagging',
    category: 'Lapangan',
    readTime: '3 mnt',
    summary:
      'Buat dan cetak label stiker QR Code standar TMII agar setiap aset fisik mudah diidentifikasi dan dipindai di lapangan.',
    targetTab: 'fixed-assets-tagging',
    targetLabel: 'Buka Cetak Tagging',
    iconKey: 'tagging',
    highlights: [
      'Generasi label QR Code otomatis dari kode unik setiap aset tetap.',
      'Pemilihan satuan atau cetak massal siap potong.',
      'Mendukung identifikasi cepat saat stock opname dan pelaporan kerusakan.'
    ],
    steps: [
      {
        title: 'Filter & Pilih Aset yang Akan Dicetak',
        detail:
          'Cari aset berdasarkan kode, nama, atau lokasi. Centang satu atau beberapa aset sekaligus untuk dimasukkan ke lembar cetak stiker.',
        cue: 'Centang Aset Terpilih'
      },
      {
        title: 'Tinjau Pratinjau Label QR',
        detail:
          'Pastikan kode aset telah berformat standar (jika belum, jalankan Generator Kode di Database Aset terlebih dahulu) sebelum mencetak.',
        cue: 'Pratinjau Stiker QR'
      },
      {
        title: 'Cetak & Perbarui Status Tagging',
        detail:
          'Klik tombol Cetak untuk membuka dialog print browser atau simpan sebagai PDF. Setelah stiker tertempel di fisik aset, tandai status "Sudah Ter-tag QR Fisik" pada database.',
        cue: 'Tombol: Cetak Label'
      }
    ],
    tips: [
      'Gunakan kertas stiker tahan air / laminasi untuk aset yang berada di area outdoor kawasan TMII.'
    ],
    faqs: [
      {
        q: 'Apakah QR Code otomatis ikut berubah jika kode aset diganti?',
        a: 'Ya, QR Code selalu dibuat mengikuti kode aset terbaru di database. Cetak ulang stiker jika aset mengalami perubahan kode.'
      }
    ]
  },
  {
    id: 'mutation',
    title: 'Mutasi Aset Tetap',
    shortTitle: 'Mutasi Aset',
    category: 'Lapangan',
    readTime: '3 mnt',
    summary:
      'Catat pemindahan aset antar lokasi, gedung, ruangan, atau PIC secara resmi beserta format Berita Acara Serah Terima siap cetak.',
    targetTab: 'fixed-assets-mutation',
    targetLabel: 'Buka Mutasi',
    iconKey: 'mutation',
    highlights: [
      'Riwayat perpindahan lokasi & penanggung jawab tercatat rapi.',
      'Pembaruan otomatis lokasi aset di database utama setelah mutasi dikonfirmasi.',
      'Pratinjau dokumen Berita Acara Mutasi yang siap dicetak atau disimpan PDF.'
    ],
    steps: [
      {
        title: 'Pilih Aset yang Dimutasi',
        detail:
          'Cari dan pilih unit aset yang akan dipindahkan dari lokasi asal. Periksa kembali kondisi fisik dan kode asetnya.',
        cue: 'Pilih Aset Asal'
      },
      {
        title: 'Tentukan Lokasi Tujuan & Detail Ruangan',
        detail:
          'Masukkan lokasi tujuan baru, detail ruangan (jika ada), penerima/PIC baru, serta alasan atau catatan pemindahan.',
        cue: 'Lokasi Tujuan & PIC Baru'
      },
      {
        title: 'Proses Mutasi & Cetak Berita Acara',
        detail:
          'Simpan transaksi mutasi untuk memperbarui lokasi di database, kemudian cetak Berita Acara Serah Terima untuk ditandatangani kedua pihak.',
        cue: 'Tombol: Cetak Berita Acara'
      }
    ],
    tips: [
      'Selalu pastikan nomor surat/tanggal serah terima tercatat agar audit jejak perpindahan aset mudah ditelusuri.'
    ],
    faqs: []
  },
  {
    id: 'opname',
    title: 'Stock Opname Periodik',
    shortTitle: 'Stock Opname',
    category: 'Lapangan',
    readTime: '3 mnt',
    summary:
      'Lakukan verifikasi fisik berkala untuk mencocokkan keberadaan, lokasi, dan kondisi aset di lapangan dengan data induk.',
    targetTab: 'fixed-assets-opname',
    targetLabel: 'Buka Stock Opname',
    iconKey: 'opname',
    highlights: [
      'Daftar periksa verifikasi fisik berdasarkan lokasi atau filter status.',
      'Pembaruan cepat kondisi fisik (Baik, Rusak Ringan, Rusak Berat, Demolished).',
      'Mendukung identifikasi aset yang hilang, berpindah tanpa mutasi, atau idle.'
    ],
    steps: [
      {
        title: 'Saring Area / Lokasi Opname',
        detail:
          'Fokuskan tim pada satu gedung atau zona terlebih dahulu dengan memilih filter lokasi agar pencacahan lebih cepat dan tertib.',
        cue: 'Filter Lokasi'
      },
      {
        title: 'Cocokkan Fisik & Catat Hasil Verifikasi',
        detail:
          'Periksa stiker QR, kesesuaian nama barang, lokasi, dan kondisinya. Jika ditemukan perbedaan kondisi atau catatan lapangan, langsung perbarui dan simpan.',
        cue: 'Update Hasil Opname'
      },
      {
        title: 'Tindak Lanjuti Temuan',
        detail:
          'Aset yang berpindah lokasi ditindaklanjuti melalui modul Mutasi, sementara aset rusak berat atau idle diusulkan masuk evaluasi Status D / pipeline disposal.',
        cue: 'Tindak Lanjut: Mutasi / Evaluasi'
      }
    ],
    tips: [
      'Lakukan opname rutin minimal setahun sekali untuk menjaga akurasi data induk dan mendukung tingkat kematangan Level 3 (Kompeten).'
    ],
    faqs: []
  },
  {
    id: 'special-assets',
    title: 'Modul Satwa, CCTV & Koleksi',
    shortTitle: 'Aset Khusus',
    category: 'Aset Khusus',
    readTime: '2 mnt',
    summary:
      'Pencatatan khusus untuk tiga kelompok aset non-standar di kawasan TMII: Satwa, CCTV Keamanan, dan Koleksi.',
    targetTab: 'animals',
    targetLabel: 'Buka Aset Satwa',
    iconKey: 'special',
    highlights: [
      'Satwa: nama lokal & latin, jenis (Aves, Reptil, Pisces, Amfibi, Mamalia), lokasi, status kesehatan.',
      'CCTV: kode kamera, merek, IP address, lokasi titik pantau, dan status (Aktif/Mati/Rusak/Perbaikan).',
      'Koleksi: inventarisasi koleksi budaya, asal daerah, kondisi, dan penempatan ruang pamer.'
    ],
    steps: [
      {
        title: 'Pilih Modul dari Navigasi Atas',
        detail:
          'Di layar desktop, gunakan tab Satwa, CCTV, atau Koleksi pada baris navigasi atas. Di ponsel, buka melalui tombol Menu di sudut kanan bawah.',
        cue: 'Menu: Satwa · CCTV · Koleksi'
      },
      {
        title: 'Tambah, Cari, dan Perbarui Data',
        detail:
          'Setiap modul dilengkapi form tambah data terstruktur, pencarian cepat, dan pengeditan status agar tim operasional terkait dapat memantau kondisinya dengan mudah.',
        cue: 'CRUD Standar Tiap Modul'
      }
    ],
    tips: [
      'Ketiga modul ini sengaja dipisahkan dari kartu KPI Dashboard utama agar laporan eksekutif tetap fokus pada Aset Tetap dan Task Management.'
    ],
    faqs: []
  },
  {
    id: 'settings',
    title: 'Pengaturan, Lokasi, Kodefikasi & Tema',
    shortTitle: 'Pengaturan',
    category: 'Pengaturan',
    readTime: '4 mnt',
    summary:
      'Pusat konfigurasi akses pengguna, struktur lokasi & detail ruangan turunan, kategori & standar kodefikasi aset, impor massal Excel/CSV, backup cloud, serta 5 tema budaya.',
    targetTab: 'whitelist',
    targetLabel: 'Buka Pengaturan',
    iconKey: 'settings',
    highlights: [
      'Whitelist Email: atur siapa saja yang diizinkan masuk ke aplikasi TMII AM.',
      'Lokasi & Detail Ruangan: kelola titik lokasi induk beserta ruangan turunannya secara hierarkis.',
      'Kodefikasi Aset: referensi resmi 7 kode termasuk Kode 1 LVA (Low Value Assets) & unduh panduan PDF.',
      'Impor Data: unggah dataset Excel/CSV dengan pratinjau validasi sebelum masuk ke database.',
      'Tema Budaya & Mode Gelap/Terang: 5 pilihan motif budaya Nusantara di pojok kanan atas.'
    ],
    steps: [
      {
        title: 'Atur Whitelist Akses Pengguna',
        detail:
          'Tambahkan alamat email resmi anggota tim agar mereka dapat login menggunakan akun Google masing-masing. Hapus email yang sudah tidak bertugas untuk menjaga keamanan data.',
        cue: 'Tab: Akses / Whitelist'
      },
      {
        title: 'Kelola Lokasi Induk & Detail Ruangan',
        detail:
          'Pilih tab Manajemen Lokasi → beralih ke "Detail Ruangan — Turunan Lokasi". Pilih Lokasi Induk (misal Office Lantai 3), lalu tambahkan ruangan seperti Ruang Finance atau Ruang Legal.',
        cue: 'Tab: Lokasi → Detail Ruangan'
      },
      {
        title: 'Tinjau Standar Kodefikasi & LVA',
        detail:
          'Periksa tabel Kode 1 (Entitas Kepemilikan termasuk LVA), Kode 2–7 untuk memastikan keseragaman format nomor aset di seluruh unit TMII.',
        cue: 'Tab: Kodefikasi Aset'
      },
      {
        title: 'Ganti Tema Budaya & Mode Tampilan',
        detail:
          'Klik tombol pill "Tema" di pojok kanan atas header untuk memilih salah satu dari 5 tema budaya Nusantara, serta ikon bulan/matahari untuk beralih antara mode Terang dan Gelap.',
        cue: 'Header Kanan: Tema & Mode'
      }
    ],
    tips: [
      'Gunakan tombol Backup Cloud pada menu profil secara berkala sebelum melakukan impor data massal atau pembersihan database.',
      'Pengaturan kolom tabel dan preferensi tema tersimpan otomatis di browser Anda.'
    ],
    faqs: [
      {
        q: 'Mengapa pengguna baru tidak bisa masuk setelah login Google?',
        a: 'Pastikan alamat emailnya sudah didaftarkan terlebih dahulu oleh Admin pada menu Pengaturan → Whitelist Email.'
      }
    ]
  },
  {
    id: 'guest-portal',
    title: 'Portal Pelaporan Tamu / Lapangan',
    shortTitle: 'Portal Laporan',
    category: 'Pengaturan',
    readTime: '2 mnt',
    summary:
      'Formulir pelaporan cepat bagi staf lapangan atau unit terkait tanpa harus mengakses dashboard penuh — laporan langsung masuk sebagai tiket tugas.',
    iconKey: 'guest',
    highlights: [
      'Pengiriman laporan kerusakan, pemindahan, atau inspeksi dengan nomor tiket otomatis.',
      'Dukungan pelaporan aset yang sudah ter-tag maupun belum ter-tag QR.',
      'Terhubung langsung ke modul Tugas & Board untuk segera ditindaklanjuti.'
    ],
    steps: [
      {
        title: 'Isi Identitas Pelapor & Jenis Laporan',
        detail:
          'Pelapor memasukkan nama, unit kerja, kontak, serta memilih jenis laporan (Kerusakan, Pemindahan, Inspeksi, atau Lainnya).',
        cue: 'Form Portal Publik'
      },
      {
        title: 'Lengkapi Detail Aset & Lokasi',
        detail:
          'Masukkan kode/nama aset (atau tandai belum ter-tag bila stiker belum ada), lokasi kejadian, deskripsi singkat, dan lampirkan foto kondisi fisik.',
        cue: 'Foto & Lokasi Kejadian'
      },
      {
        title: 'Pantau di Modul Tugas & Board',
        detail:
          'Setelah dikirim, laporan otomatis muncul sebagai tugas baru di Tugas & Board sehingga tim terkait dapat menindaklanjuti dan memperbarui status hingga selesai.',
        cue: 'Masuk ke: Tugas & Board'
      }
    ],
    tips: [
      'Foto yang jelas sangat membantu tim teknis menentukan prioritas penanganan sebelum turun ke lokasi.'
    ],
    faqs: []
  }
];

const CATEGORIES = ['Semua', 'Eksekutif', 'Aset Tetap', 'Lapangan', 'Aset Khusus', 'Pengaturan'] as const;

interface HelpGuideProps {
  theme: AppTheme;
  onNavigate: (tab: GuideNavTarget) => void;
}

const renderSectionIcon = (iconKey: GuideSection['iconKey'], size = 18) => {
  switch (iconKey) {
    case 'dashboard':
      return <LayoutDashboard size={size} />;
    case 'tasks':
      return <CheckSquare size={size} />;
    case 'milestones':
      return <Target size={size} />;
    case 'fixed-assets':
      return <Database size={size} />;
    case 'depreciation':
      return <TrendingDown size={size} />;
    case 'locations':
      return <MapPin size={size} />;
    case 'maintenance':
      return <Wrench size={size} />;
    case 'tagging':
      return <QrCode size={size} />;
    case 'mutation':
      return <ArrowLeftRight size={size} />;
    case 'opname':
      return <ClipboardCheck size={size} />;
    case 'special':
      return <Layers size={size} />;
    case 'settings':
      return <SlidersHorizontal size={size} />;
    case 'guest':
      return <MessageSquareWarning size={size} />;
  }
};

export default function HelpGuide({ theme, onNavigate }: HelpGuideProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('Semua');
  const [activeSectionId, setActiveSectionId] = useState<string>(GUIDE_SECTIONS[0].id);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(READ_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(readIds));
    } catch {
      // ignore storage errors
    }
  }, [readIds]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GUIDE_SECTIONS.filter(sec => {
      const matchCategory = selectedCategory === 'Semua' || sec.category === selectedCategory;
      if (!matchCategory) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.shortTitle.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.category.toLowerCase().includes(q) ||
        sec.highlights.some(h => h.toLowerCase().includes(q)) ||
        sec.steps.some(s => s.title.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q)) ||
        sec.faqs.some(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory]);

  // Keep activeSectionId valid when filtering
  const activeSection = useMemo(() => {
    const found = filteredSections.find(s => s.id === activeSectionId);
    return found || filteredSections[0] || GUIDE_SECTIONS[0];
  }, [filteredSections, activeSectionId]);

  const currentIdx = filteredSections.findIndex(s => s.id === activeSection.id);
  const prevSection = currentIdx > 0 ? filteredSections[currentIdx - 1] : null;
  const nextSection = currentIdx >= 0 && currentIdx < filteredSections.length - 1 ? filteredSections[currentIdx + 1] : null;

  const isRead = readIds.includes(activeSection.id);
  const readCount = readIds.filter(id => GUIDE_SECTIONS.some(s => s.id === id)).length;
  const readPct = Math.round((readCount / GUIDE_SECTIONS.length) * 100);

  const toggleRead = (id: string) => {
    setReadIds(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]));
  };

  const handleSelectSection = (id: string) => {
    setActiveSectionId(id);
    setOpenFaqIndex(0);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Semua');
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Hero Banner */}
      <div className="studio-card-dark p-6 md:p-7 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 opacity-[0.22] pointer-events-none">
          <CulturalMotifIcon themeId={theme.id} size={220} color="#F5E6B8" />
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/85 text-[11px] font-semibold">
              <BookOpen size={13} />
              <span>Buku Panduan Pengguna</span>
            </div>
            <h1 className="text-2xl sm:text-[30px] font-display font-bold tracking-tight text-white leading-tight">
              Pusat Bantuan &amp; Panduan TMII AM
            </h1>
            <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
              Dokumentasi visual langkah demi langkah untuk setiap modul aplikasi — mulai dari Dashboard eksekutif, database aset tetap, kegiatan lapangan, hingga pengaturan sistem.
            </p>
          </div>

          {/* Reading Progress + Print */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <div className="bg-white/10 border border-white/10 rounded-2xl px-4 py-3 min-w-[210px]">
              <div className="flex items-center justify-between text-[11px] text-white/75 font-medium">
                <span>Progres Membaca</span>
                <span className="font-semibold text-white tabular-nums">
                  {readCount}/{GUIDE_SECTIONS.length} ({readPct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 mt-2 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: '#F5E6B8' }}
                  initial={false}
                  animate={{ width: `${readPct}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-white text-neutral-950 text-xs font-semibold hover:bg-white/90 transition-colors cursor-pointer no-print"
            >
              <Printer size={14} />
              <span>Cetak Panduan</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search & Category Pills */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari modul, fitur, atau pertanyaan..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full text-xs bg-white dark:bg-[#17171A] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2"
            style={{ ['--tw-ring-color' as any]: `${theme.primaryColor}40` }}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORIES.map(cat => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border-transparent font-semibold'
                    : 'bg-white dark:bg-[#17171A] text-neutral-600 dark:text-neutral-300 border-black/[0.08] dark:border-white/[0.09] hover:border-black/[0.18] dark:hover:border-white/[0.2]'
                }`}
              >
                {cat}
              </button>
            );
          })}
          {(searchQuery || selectedCategory !== 'Semua') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty Search Result */}
      {filteredSections.length === 0 ? (
        <div className="studio-card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-black/[0.04] dark:bg-white/[0.06] text-neutral-400">
            <Search size={22} />
          </div>
          <h3 className="text-base font-display font-semibold text-neutral-900 dark:text-neutral-100">
            Panduan tidak ditemukan
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
            Tidak ada modul yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;. Coba kata kunci lain seperti QR, mutasi, opname, atau LVA.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Tampilkan Semua Panduan</span>
          </button>
        </div>
      ) : (
        /* Main Two-Column Guide Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-start">
          {/* Left Directory List */}
          <aside className="lg:col-span-4 studio-card p-3 space-y-1.5 lg:sticky lg:top-20 no-print">
            <div className="px-3 pt-1.5 pb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Daftar Modul ({filteredSections.length})
              </span>
              {readCount > 0 && (
                <button
                  type="button"
                  onClick={() => setReadIds([])}
                  className="text-[11px] font-medium text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Reset tanda
                </button>
              )}
            </div>

            <div className="space-y-1 max-h-[58vh] lg:max-h-[68vh] overflow-y-auto pr-0.5">
              {filteredSections.map(sec => {
                const isActive = sec.id === activeSection.id;
                const done = readIds.includes(sec.id);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleSelectSection(sec.id)}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all cursor-pointer border ${
                      isActive
                        ? 'text-white border-transparent shadow-sm'
                        : 'bg-transparent border-transparent hover:bg-black/[0.035] dark:hover:bg-white/[0.05] text-neutral-700 dark:text-neutral-200'
                    }`}
                    style={
                      isActive
                        ? { backgroundColor: '#141416' }
                        : undefined
                    }
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-white/15 text-white'
                          : 'bg-black/[0.045] dark:bg-white/[0.07] text-neutral-600 dark:text-neutral-300'
                      }`}
                    >
                      {renderSectionIcon(sec.iconKey, 16)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold truncate">{sec.shortTitle}</div>
                      <div
                        className={`text-[10.5px] flex items-center gap-1.5 mt-0.5 ${
                          isActive ? 'text-white/65' : 'text-neutral-400 dark:text-neutral-500'
                        }`}
                      >
                        <span>{sec.category}</span>
                        <span>•</span>
                        <span>{sec.readTime}</span>
                      </div>
                    </div>

                    {done ? (
                      <CheckCircle2
                        size={16}
                        className={isActive ? 'text-emerald-300 shrink-0' : 'text-emerald-500 shrink-0'}
                      />
                    ) : (
                      <Circle
                        size={14}
                        className={isActive ? 'text-white/30 shrink-0' : 'text-neutral-300 dark:text-neutral-600 shrink-0'}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Detailed Reading Pane */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.article
                key={activeSection.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="studio-card p-5 sm:p-7 space-y-6"
              >
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-black/[0.07] dark:border-white/[0.08]">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                        style={{
                          backgroundColor: `${theme.primaryColor}15`,
                          color: theme.primaryColor
                        }}
                      >
                        {activeSection.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                        <Clock size={12} />
                        Estimasi baca {activeSection.readTime}
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-display font-bold text-neutral-900 dark:text-neutral-50 tracking-tight">
                      {activeSection.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-2xl">
                      {activeSection.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => toggleRead(activeSection.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                        isRead
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                          : 'bg-white dark:bg-[#1C1C20] text-neutral-700 dark:text-neutral-200 border-black/[0.09] dark:border-white/[0.12] hover:bg-neutral-50 dark:hover:bg-[#232328]'
                      }`}
                    >
                      <CheckCircle2 size={14} />
                      <span>{isRead ? 'Sudah Dibaca' : 'Tandai Dibaca'}</span>
                    </button>

                    {activeSection.targetTab && (
                      <button
                        type="button"
                        onClick={() => onNavigate(activeSection.targetTab!)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shadow-xs"
                        style={{ backgroundColor: theme.primaryColor }}
                      >
                        <span>{activeSection.targetLabel || 'Buka Modul'}</span>
                        <ExternalLink size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Highlights / Fitur Utama */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                    <Sparkles size={13} style={{ color: theme.primaryColor }} />
                    <span>Fitur Utama Modul Ini</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeSection.highlights.map((item, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2.5 p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.035] border border-black/[0.05] dark:border-white/[0.06]"
                      >
                        <CheckCircle2
                          size={15}
                          className="shrink-0 mt-0.5"
                          style={{ color: theme.primaryColor }}
                        />
                        <span className="text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed">
                          {item}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual Step-by-Step Workflow */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Alur Penggunaan Langkah Demi Langkah
                  </h3>

                  <div className="space-y-3">
                    {activeSection.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3.5 p-4 rounded-2xl bg-white dark:bg-[#1A1A1E] border border-black/[0.07] dark:border-white/[0.08]"
                      >
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 tabular-nums mt-0.5"
                          style={{ backgroundColor: theme.primaryColor }}
                        >
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                              {step.title}
                            </h4>
                            {step.cue && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-medium bg-black/[0.045] dark:bg-white/[0.07] text-neutral-600 dark:text-neutral-300">
                                {step.cue}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Practical Tips */}
                {activeSection.tips.length > 0 && (
                  <div className="rounded-2xl p-4 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                      <Lightbulb size={15} />
                      <span>Tips Praktis</span>
                    </div>
                    <ul className="space-y-1.5 pl-1">
                      {activeSection.tips.map((tip, i) => (
                        <li
                          key={i}
                          className="text-xs text-amber-900/85 dark:text-amber-100/80 leading-relaxed flex items-start gap-2"
                        >
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Collapsible FAQ */}
                {activeSection.faqs.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Tanya Jawab Singkat
                    </h3>
                    <div className="space-y-2">
                      {activeSection.faqs.map((faq, idx) => {
                        const open = openFaqIndex === idx;
                        return (
                          <div
                            key={idx}
                            className="rounded-2xl border border-black/[0.07] dark:border-white/[0.08] overflow-hidden bg-black/[0.015] dark:bg-white/[0.025]"
                          >
                            <button
                              type="button"
                              onClick={() => setOpenFaqIndex(open ? null : idx)}
                              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-xs font-semibold text-neutral-900 dark:text-neutral-100 cursor-pointer"
                            >
                              <span>{faq.q}</span>
                              <ChevronDown
                                size={15}
                                className={`text-neutral-400 shrink-0 transition-transform duration-200 ${
                                  open ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            <AnimatePresence initial={false}>
                              {open && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.16 }}
                                  className="overflow-hidden"
                                >
                                  <div className="px-4 pb-3.5 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                                    {faq.a}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Prev / Next Navigation Footer */}
                <div className="pt-4 border-t border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between gap-3 no-print">
                  {prevSection ? (
                    <button
                      type="button"
                      onClick={() => handleSelectSection(prevSection.id)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-black/[0.04] dark:bg-white/[0.06] text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.08] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                    >
                      <ArrowLeft size={14} />
                      <span className="truncate max-w-[140px] sm:max-w-[200px]">{prevSection.shortTitle}</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  {nextSection ? (
                    <button
                      type="button"
                      onClick={() => handleSelectSection(nextSection.id)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <span className="truncate max-w-[140px] sm:max-w-[200px]">{nextSection.shortTitle}</span>
                      <ArrowRight size={14} />
                    </button>
                  ) : (
                    <div />
                  )}
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
