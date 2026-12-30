import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  Check,
  AlertCircle,
  Trash2,
  ArrowRight,
  Database,
  HelpCircle,
  FileText
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { PER51_ASSET_CLASSES, PER51_DISPOSAL_STAGES, Per51AssetClass, Per51DisposalStage, Per51PortfolioCode } from '../lib/per51';

interface ImportDataPanelProps {
  type: 'tasks' | 'fixed-assets' | 'animals' | 'cctv' | 'mep' | 'museum';
  onImport: (parsedData: any[]) => Promise<void>;
  onClose?: () => void;
}

// Helper functions for Excel / CSV format conversion
const formatToIsoDate = (val: any): string => {
  if (!val) return '';
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return '';
    return val.toISOString().split('T')[0];
  }
  if (typeof val === 'number' && val > 20000 && val < 65000) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(excelEpoch.getTime() + val * 86400000);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  }
  const str = String(val).trim();
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const [_, d, m, y] = dmyMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const ymdMatch = str.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (ymdMatch) {
    const [_, y, m, d] = ymdMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return str;
};

const formatToNumber = (val: any): number => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const str = String(val).replace(/Rp|\s/gi, '').trim();
  if (str.includes(',') && !str.includes('.')) {
    const cleaned = str.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
  }
  if (str.includes('.') && str.includes(',')) {
    const cleaned = str.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
  }
  // Handle Indonesian thousand separator dots (e.g. "65.000.000")
  if (/^\d{1,3}(\.\d{3})+$/.test(str)) {
    return Number(str.replace(/\./g, '')) || 0;
  }
  const cleaned = str.replace(/,/g, '');
  return Number(cleaned) || 0;
};

const normalizeHeaderStr = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

const normalizePortfolioStatus = (raw: string): Per51PortfolioCode | '' => {
  const s = raw.trim().toLowerCase();
  if (!s) return '';
  if (s === 'a' || s.startsWith('status a') || s.includes('dikerjasamakan') || s.includes('kso')) return 'A';
  if (s === 'b' || s.startsWith('status b') || s.includes('potensial')) return 'B';
  if (s === 'c' || s.startsWith('status c') || s.includes('operasional')) return 'C';
  if (s === 'd' || s.startsWith('status d') || s.includes('evaluasi') || s.includes('idle')) return 'D';
  return '';
};

const normalizeAssetClass = (raw: string): Per51AssetClass | '' => {
  const s = raw.trim().toLowerCase();
  if (!s) return '';
  const exact = PER51_ASSET_CLASSES.find(cls => cls.toLowerCase() === s);
  if (exact) return exact;
  if (s.includes('tanah') || s.includes('lahan')) return 'Tanah';
  if (s.includes('lapangan')) return 'Bangunan Lapangan';
  if (s.includes('prasarana') || s.includes('infrastruktur') || s.includes('landskap')) return 'Bangunan Prasarana';
  if (s.includes('gedung') || s.includes('bangunan')) return 'Bangunan Gedung';
  if (s.includes('kendaraan')) return 'Kendaraan Bermotor';
  if (s.includes('perabot') || s.includes('furniture') || s.includes('interior')) return 'Perabotan & Perlengkapan';
  if (s.includes('instalasi') || s.includes('jaringan') || s.includes('it')) return 'Instalasi & Jaringan';
  if (s.includes('mesin') || s.includes('peralatan')) return 'Mesin & Peralatan';
  return '';
};

const normalizeTaggingBoolean = (raw: any): boolean | undefined => {
  if (typeof raw === 'boolean') return raw;
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return undefined;
  if (['sudah ter-tag', 'sudah tertag', 'ter-tag', 'tertag', 'ya', 'yes', 'true', '1', 'sudah'].includes(s)) {
    return true;
  }
  if (['belum ter-tag', 'belum tertag', 'belum', 'tidak', 'no', 'false', '0'].includes(s)) {
    return false;
  }
  return undefined;
};

const normalizeDisposalStage = (raw: string): Per51DisposalStage | '' => {
  const s = raw.trim().toLowerCase();
  if (!s || s === '-') return '';
  const exact = PER51_DISPOSAL_STAGES.find(st => st.toLowerCase() === s);
  if (exact) return exact;
  if (s.includes('usulan')) return 'Usulan';
  if (s.includes('kjpp') || s.includes('review')) return 'Review / KJPP';
  if (s.includes('dekom') || s.includes('rups')) return 'Proses Dekom / RUPS';
  if (s.includes('hapus buku') || s.includes('arsip')) return 'Sudah Hapus Buku (Arsip)';
  return '';
};

const matchEnumCaseInsensitive = (raw: string, allowed: string[], fallback: string): string => {
  const s = raw.trim().toLowerCase();
  if (!s) return fallback;
  const found = allowed.find(item => item.toLowerCase() === s);
  return found || fallback;
};

interface GuidanceItem {
  'Nama Kolom': string;
  Status: 'Wajib' | 'Opsional';
  Contoh: string;
  Keterangan: string;
}

interface ImportModuleConfig {
  title: string;
  fileSlug: string;
  headers: string[];
  mapping: Record<string, string>;
  defaults: Record<string, any>;
  required: string[];
  guidance: GuidanceItem[];
  sample: Record<string, any>[];
}

export default function ImportDataPanel({ type, onImport, onClose }: ImportDataPanelProps) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [successCount, setSuccessCount] = useState<number | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = new Date().toISOString().split('T')[0];

  const config: Record<ImportDataPanelProps['type'], ImportModuleConfig> = {
    'fixed-assets': {
      title: 'Database Aset Tetap',
      fileSlug: 'fixed-assets',
      headers: [
        'Kode Aset',
        'Nama Barang',
        'Status Portofolio',
        'Kelas Aset',
        'Aset / LVA',
        'Kepemilikan',
        'Area / Wilayah',
        'Lokasi',
        'Detail Ruangan',
        'PIC / User',
        'Merk & Tipe',
        'Kategori',
        'Jenis',
        'Tanggal Perolehan',
        'Nilai Perolehan (IDR)',
        'Metode Depresiasi',
        'Golongan Pajak',
        'Masa Manfaat',
        'Nilai Residu (IDR)',
        'Kondisi',
        'Status Tagging',
        'Status Operasional',
        'Tahap Disposal',
        'Tanggal Mulai Idle',
        'Terakhir Servis',
        'Prediksi Servis Berikutnya',
        'Foto Aset',
        'Lampiran GDrive',
        'Keterangan'
      ],
      mapping: {
        'Kode Aset': 'code',
        'Kode': 'code',
        'Asset Code': 'code',
        'ID Aset': 'code',
        'Nama Barang': 'name',
        'Nama Aset': 'name',
        'Nama': 'name',
        'Asset Name': 'name',
        'Status Portofolio': 'portfolioStatus',
        'Status Portofolio (PER-51)': 'portfolioStatus',
        'Portofolio': 'portfolioStatus',
        'Portfolio Status': 'portfolioStatus',
        'Kelas Aset': 'assetClassPer51',
        'Kelas Aset (PER-51)': 'assetClassPer51',
        'Kelas Aset (PER-51 Pasal 5)': 'assetClassPer51',
        'Asset Class': 'assetClassPer51',
        'Aset / LVA': 'classification',
        'Aset/LVA': 'classification',
        'Klasifikasi': 'classification',
        'Klasifikasi Aset / LVA': 'classification',
        'Classification': 'classification',
        'Kepemilikan': 'ownership',
        'Ownership': 'ownership',
        'Entitas Pemilik': 'ownership',
        'Area / Wilayah': 'area',
        'Area': 'area',
        'Wilayah': 'area',
        'Wilayah / Area': 'area',
        'Lokasi': 'location',
        'Lokasi Penempatan': 'location',
        'Lokasi & Ruangan': 'location',
        'Location': 'location',
        'Detail Ruangan': 'room',
        'Ruangan': 'room',
        'Titik Ruangan': 'room',
        'Room': 'room',
        'PIC / User': 'picUser',
        'PIC': 'picUser',
        'User': 'picUser',
        'Penanggung Jawab': 'picUser',
        'Merk & Tipe': 'brand',
        'Merk dan Tipe': 'brand',
        'Merk / Tipe': 'brand',
        'Merk': 'brand',
        'Merek': 'brand',
        'Brand': 'brand',
        'Kategori': 'category',
        'Kategori Aset': 'category',
        'Category': 'category',
        'Jenis': 'type',
        'Jenis Aset': 'type',
        'Tipe': 'type',
        'Type': 'type',
        'Tanggal Perolehan': 'acquisitionDate',
        'Tanggal Beli': 'acquisitionDate',
        'Acquisition Date': 'acquisitionDate',
        'Nilai Perolehan (IDR)': 'acquisitionCost',
        'Nilai Perolehan': 'acquisitionCost',
        'Harga Perolehan': 'acquisitionCost',
        'Harga Beli': 'acquisitionCost',
        'Acquisition Cost': 'acquisitionCost',
        'Metode Depresiasi': 'depreciationMethod',
        'Metode Penyusutan': 'depreciationMethod',
        'Depreciation Method': 'depreciationMethod',
        'Golongan Pajak': 'usefulLifeGroup',
        'Kelompok Pajak': 'usefulLifeGroup',
        'Kelompok Masa Manfaat': 'usefulLifeGroup',
        'Tax Group': 'usefulLifeGroup',
        'Masa Manfaat': 'usefulLife',
        'Umur Ekonomis': 'usefulLife',
        'Useful Life': 'usefulLife',
        'Nilai Residu (IDR)': 'salvageValue',
        'Nilai Residu': 'salvageValue',
        'Nilai Sisa': 'salvageValue',
        'Salvage Value': 'salvageValue',
        'Kondisi': 'condition',
        'Kondisi Fisik': 'condition',
        'Condition': 'condition',
        'Status Tagging': 'isTagged',
        'Tagging': 'isTagged',
        'Tagging QR': 'isTagged',
        'Sudah Ter-tag': 'isTagged',
        'Status Operasional': 'status',
        'Status': 'status',
        'Status Aset': 'status',
        'Tahap Disposal': 'disposalStage',
        'Status Disposal': 'disposalStage',
        'Pipeline Disposal': 'disposalStage',
        'Disposal Stage': 'disposalStage',
        'Tanggal Mulai Idle': 'idleSince',
        'Mulai Idle': 'idleSince',
        'Idle Since': 'idleSince',
        'Terakhir Servis': 'lastMaintenance',
        'Terakhir Pemeliharaan': 'lastMaintenance',
        'Tgl Servis Terakhir': 'lastMaintenance',
        'Last Maintenance': 'lastMaintenance',
        'Prediksi Servis Berikutnya': 'nextMaintenance',
        'Pemeliharaan Berikutnya': 'nextMaintenance',
        'Servis Berikutnya': 'nextMaintenance',
        'Next Maintenance': 'nextMaintenance',
        'Foto Aset': 'photoUrl',
        'Foto & Lampiran': 'photoUrl',
        'URL Foto': 'photoUrl',
        'Link Foto': 'photoUrl',
        'Photo URL': 'photoUrl',
        'Lampiran GDrive': 'driveFileUrl',
        'Lampiran Drive': 'driveFileUrl',
        'Link GDrive': 'driveFileUrl',
        'Drive URL': 'driveFileUrl',
        'Drive File': 'driveFileUrl',
        'Keterangan': 'notes',
        'Catatan': 'notes',
        'Notes': 'notes'
      },
      defaults: {
        portfolioStatus: 'C',
        assetClassPer51: 'Mesin & Peralatan',
        classification: 'Aset',
        ownership: 'PT Bhumi Visatanda Indonesia',
        area: 'Wilayah Barat',
        location: 'Office Lantai 1',
        room: '',
        picUser: '',
        brand: '-',
        category: 'Peralatan & Mesin',
        type: 'Alat Kantor',
        acquisitionDate: today,
        acquisitionCost: 0,
        depreciationMethod: 'Garis Lurus',
        usefulLifeGroup: 'Kelompok 1 (4 Tahun)',
        usefulLife: '4 Tahun',
        salvageValue: 0,
        condition: 'Baik',
        isTagged: false,
        status: 'Aktif',
        disposalStage: '',
        idleSince: '',
        lastMaintenance: '',
        nextMaintenance: '',
        photoUrl: '',
        driveFileUrl: '',
        notes: ''
      },
      required: ['Kode Aset', 'Nama Barang'],
      guidance: [
        { 'Nama Kolom': 'Kode Aset', Status: 'Wajib', Contoh: 'BHV1.13.ITT01.25-001', Keterangan: 'Kode unik aset TMII 7 segmen (K1K2.K3.K4K5.K6-K7). Wajib diisi (dapat distandarisasi ulang lewat Generator Kode).' },
        { 'Nama Kolom': 'Nama Barang', Status: 'Wajib', Contoh: 'Server Rack Data Center Dell PowerEdge', Keterangan: 'Nama jelas barang / aset tetap.' },
        { 'Nama Kolom': 'Status Portofolio', Status: 'Opsional', Contoh: 'A / B / C / D', Keterangan: 'A = Dikerjasamakan, B = Potensial, C = Operasional, D = Evaluasi (Idle). Default: C.' },
        { 'Nama Kolom': 'Kelas Aset', Status: 'Opsional', Contoh: 'Mesin & Peralatan', Keterangan: 'Pilihan baku: Tanah | Bangunan Lapangan | Bangunan Prasarana | Bangunan Gedung | Kendaraan Bermotor | Mesin & Peralatan | Perabotan & Perlengkapan | Instalasi & Jaringan.' },
        { 'Nama Kolom': 'Aset / LVA', Status: 'Opsional', Contoh: 'Aset atau LVA', Keterangan: 'Aset (Kapitalisasi) atau LVA (Low Value Assets). Jika LVA, Kepemilikan disinkronkan ke Low Value Assets. Default: Aset.' },
        { 'Nama Kolom': 'Kepemilikan', Status: 'Opsional', Contoh: 'PT Bhumi Visatanda Indonesia', Keterangan: 'Entitas Kode 1: Barang Milik Negara | PT Taman Wisata Candi | PT Bhumi Visatanda Indonesia | Kementrian | Pemerintah Provinsi | Mitra / Vendor | Low Value Assets.' },
        { 'Nama Kolom': 'Area / Wilayah', Status: 'Opsional', Contoh: 'Wilayah Barat', Keterangan: 'Zona kawasan TMII: Wilayah Utara | Wilayah Selatan | Wilayah Barat | Wilayah Timur | Wilayah Pusat.' },
        { 'Nama Kolom': 'Lokasi', Status: 'Opsional', Contoh: 'Office Lantai 3', Keterangan: 'Nama lokasi induk penempatan fisik aset (Kode 3).' },
        { 'Nama Kolom': 'Detail Ruangan', Status: 'Opsional', Contoh: 'Ruang Finance', Keterangan: 'Nama ruangan turunan di dalam lokasi induk (muncul di tabel & label QR).' },
        { 'Nama Kolom': 'PIC / User', Status: 'Opsional', Contoh: 'Tim IT Operasional', Keterangan: 'Nama pengguna atau penanggung jawab unit aset.' },
        { 'Nama Kolom': 'Merk & Tipe', Status: 'Opsional', Contoh: 'Dell EMC PowerEdge R740', Keterangan: 'Merek, model, atau spesifikasi pabrikan.' },
        { 'Nama Kolom': 'Kategori', Status: 'Opsional', Contoh: 'IT & Telekomunikasi', Keterangan: 'Kelompok kategori aset utama TMII (Kode 4).' },
        { 'Nama Kolom': 'Jenis', Status: 'Opsional', Contoh: 'PC / Desktop', Keterangan: 'Sub-jenis aset spesifik (Kode 5).' },
        { 'Nama Kolom': 'Tanggal Perolehan', Status: 'Opsional', Contoh: '2025-01-15', Keterangan: 'Format YYYY-MM-DD atau format tanggal Excel.' },
        { 'Nama Kolom': 'Nilai Perolehan (IDR)', Status: 'Opsional', Contoh: '65000000', Keterangan: 'Harga perolehan dalam Rupiah (angka tanpa simbol Rp).' },
        { 'Nama Kolom': 'Metode Depresiasi', Status: 'Opsional', Contoh: 'Garis Lurus', Keterangan: 'Garis Lurus | Saldo Menurun | Tidak Disusutkan (khusus Tanah). Default: Garis Lurus.' },
        { 'Nama Kolom': 'Golongan Pajak', Status: 'Opsional', Contoh: 'Kelompok 1 (4 Tahun)', Keterangan: 'Kelompok tarif penyusutan fiskal atau tanah_non_depresiasi.' },
        { 'Nama Kolom': 'Masa Manfaat', Status: 'Opsional', Contoh: '4 Tahun', Keterangan: 'Estimasi umur ekonomis aset (contoh: 4 Tahun, 8 Tahun, 20 Tahun, Tidak Disusutkan).' },
        { 'Nama Kolom': 'Nilai Residu (IDR)', Status: 'Opsional', Contoh: '0', Keterangan: 'Estimasi nilai sisa setelah masa manfaat habis. Default: 0.' },
        { 'Nama Kolom': 'Kondisi', Status: 'Opsional', Contoh: 'Baik', Keterangan: 'Baik | Rusak Ringan | Rusak Berat | Demolished. Default: Baik.' },
        { 'Nama Kolom': 'Status Tagging', Status: 'Opsional', Contoh: 'Sudah Ter-tag', Keterangan: 'Sudah Ter-tag atau Belum Ter-tag (mendukung Ya/Tidak). Default: Belum Ter-tag.' },
        { 'Nama Kolom': 'Status Operasional', Status: 'Opsional', Contoh: 'Aktif', Keterangan: 'Aktif | Non-Aktif | Diperbaiki | Dihapuskan. Default: Aktif.' },
        { 'Nama Kolom': 'Tahap Disposal', Status: 'Opsional', Contoh: 'Usulan', Keterangan: 'Kosongkan jika aktif, atau isi: Usulan | Review / KJPP | Proses Dekom / RUPS | Sudah Hapus Buku (Arsip).' },
        { 'Nama Kolom': 'Tanggal Mulai Idle', Status: 'Opsional', Contoh: '2025-02-01', Keterangan: 'Isi khusus aset Status D (Idle) untuk memantau durasi >12 bulan (YYYY-MM-DD).' },
        { 'Nama Kolom': 'Terakhir Servis', Status: 'Opsional', Contoh: '2026-01-10', Keterangan: 'Tanggal pemeliharaan terakhir (YYYY-MM-DD).' },
        { 'Nama Kolom': 'Prediksi Servis Berikutnya', Status: 'Opsional', Contoh: '2026-07-10', Keterangan: 'Jadwal pemeliharaan berikutnya (YYYY-MM-DD).' },
        { 'Nama Kolom': 'Foto Aset', Status: 'Opsional', Contoh: 'https://...', Keterangan: 'URL foto dokumentasi aset.' },
        { 'Nama Kolom': 'Lampiran GDrive', Status: 'Opsional', Contoh: 'https://drive.google.com/...', Keterangan: 'Tautan Google Drive dokumen pendukung / BAST.' },
        { 'Nama Kolom': 'Keterangan', Status: 'Opsional', Contoh: 'Server operasional TMII', Keterangan: 'Catatan tambahan, nomor seri, atau info fisik lainnya.' }
      ],
      sample: [
        {
          'Kode Aset': 'BHV1.13.ITT01.25-001',
          'Nama Barang': 'Server Rack Data Center Dell PowerEdge',
          'Status Portofolio': 'C',
          'Kelas Aset': 'Instalasi & Jaringan',
          'Aset / LVA': 'Aset',
          'Kepemilikan': 'PT Bhumi Visatanda Indonesia',
          'Area / Wilayah': 'Wilayah Barat',
          'Lokasi': 'Office Lantai 1',
          'Detail Ruangan': 'Ruang Server IT',
          'PIC / User': 'Tim IT Operasional',
          'Merk & Tipe': 'Dell EMC PowerEdge R740',
          'Kategori': 'IT & Telekomunikasi',
          'Jenis': 'Server & Data Center',
          'Tanggal Perolehan': '2025-01-15',
          'Nilai Perolehan (IDR)': 65000000,
          'Metode Depresiasi': 'Garis Lurus',
          'Golongan Pajak': 'Kelompok 1 (4 Tahun)',
          'Masa Manfaat': '4 Tahun',
          'Nilai Residu (IDR)': 1000000,
          'Kondisi': 'Baik',
          'Status Tagging': 'Sudah Ter-tag',
          'Status Operasional': 'Aktif',
          'Tahap Disposal': '',
          'Tanggal Mulai Idle': '',
          'Terakhir Servis': '2026-01-10',
          'Prediksi Servis Berikutnya': '2026-07-10',
          'Foto Aset': '',
          'Lampiran GDrive': '',
          'Keterangan': 'Server sentral basis data operasional TMII'
        },
        {
          'Kode Aset': 'BMN1.16.TNH03.20-001',
          'Nama Barang': 'Lahan Area Parkir Barat',
          'Status Portofolio': 'A',
          'Kelas Aset': 'Tanah',
          'Aset / LVA': 'Aset',
          'Kepemilikan': 'Barang Milik Negara',
          'Area / Wilayah': 'Wilayah Barat',
          'Lokasi': 'Parkir Barat',
          'Detail Ruangan': '',
          'PIC / User': 'Asset Management',
          'Merk & Tipe': 'Sertifikat HPL No. 12',
          'Kategori': 'Tanah',
          'Jenis': 'Lahan Parkir',
          'Tanggal Perolehan': '2020-01-01',
          'Nilai Perolehan (IDR)': 2500000000,
          'Metode Depresiasi': 'Tidak Disusutkan',
          'Golongan Pajak': 'tanah_non_depresiasi',
          'Masa Manfaat': 'Tidak Disusutkan',
          'Nilai Residu (IDR)': 0,
          'Kondisi': 'Baik',
          'Status Tagging': 'Sudah Ter-tag',
          'Status Operasional': 'Aktif',
          'Tahap Disposal': '',
          'Tanggal Mulai Idle': '',
          'Terakhir Servis': '',
          'Prediksi Servis Berikutnya': '',
          'Foto Aset': '',
          'Lampiran GDrive': '',
          'Keterangan': 'Lahan parkir zona barat yang dikerjasamakan'
        },
        {
          'Kode Aset': 'LVA1.15.ITT03.26-001',
          'Nama Barang': 'Portable Printer Thermal Iware C5813',
          'Status Portofolio': 'D',
          'Kelas Aset': 'Mesin & Peralatan',
          'Aset / LVA': 'LVA',
          'Kepemilikan': 'Low Value Assets',
          'Area / Wilayah': 'Wilayah Barat',
          'Lokasi': 'Office Lantai 3',
          'Detail Ruangan': 'Ruang Finance',
          'PIC / User': 'Divisi Keuangan',
          'Merk & Tipe': 'Iware C5813',
          'Kategori': 'IT & Telekomunikasi',
          'Jenis': 'Printer & Scanner',
          'Tanggal Perolehan': '2024-03-10',
          'Nilai Perolehan (IDR)': 750000,
          'Metode Depresiasi': 'Garis Lurus',
          'Golongan Pajak': 'Kelompok 1 (4 Tahun)',
          'Masa Manfaat': '4 Tahun',
          'Nilai Residu (IDR)': 0,
          'Kondisi': 'Rusak Berat',
          'Status Tagging': 'Belum Ter-tag',
          'Status Operasional': 'Non-Aktif',
          'Tahap Disposal': 'Usulan',
          'Tanggal Mulai Idle': '2025-01-15',
          'Terakhir Servis': '',
          'Prediksi Servis Berikutnya': '',
          'Foto Aset': '',
          'Lampiran GDrive': '',
          'Keterangan': 'Contoh aset LVA berstatus D (Idle) dalam usulan penghapusbukuan'
        }
      ]
    },
    tasks: {
      title: 'Tugas & Pekerjaan',
      fileSlug: 'tasks',
      headers: [
        'Judul',
        'Deskripsi',
        'Status',
        'Petugas',
        'Tanggal Mulai',
        'Tenggat Waktu',
        'Prioritas',
        'Kategori',
        'Lampiran GDrive',
        'Nama Lampiran',
        'Catatan'
      ],
      mapping: {
        Judul: 'title',
        'Judul Tugas': 'title',
        Tugas: 'title',
        Deskripsi: 'description',
        Status: 'status',
        Petugas: 'assignee',
        'Penanggung Jawab': 'assignee',
        PIC: 'assignee',
        'Tanggal Mulai': 'startDate',
        'Tenggat Waktu': 'dueDate',
        Tenggat: 'dueDate',
        'Tenggat & Tanggal': 'dueDate',
        Prioritas: 'priority',
        Kategori: 'category',
        'Lampiran GDrive': 'driveFileUrl',
        'Link GDrive': 'driveFileUrl',
        'Lampiran Drive': 'driveFileUrl',
        'Nama Lampiran': 'driveFileName',
        Catatan: 'notes',
        Keterangan: 'notes'
      },
      defaults: {
        status: 'Belum Dimulai',
        priority: 'Sedang',
        category: 'Umum',
        assignee: 'Staf Lapangan',
        startDate: today,
        dueDate: today,
        description: '',
        driveFileUrl: '',
        driveFileName: '',
        notes: ''
      },
      required: ['Judul'],
      guidance: [
        { 'Nama Kolom': 'Judul', Status: 'Wajib', Contoh: 'Stock Opname Office Lantai 3', Keterangan: 'Judul singkat tugas yang jelas.' },
        { 'Nama Kolom': 'Deskripsi', Status: 'Opsional', Contoh: 'Verifikasi fisik seluruh perangkat IT dan furniture.', Keterangan: 'Rincian ruang lingkup pekerjaan.' },
        { 'Nama Kolom': 'Status', Status: 'Opsional', Contoh: 'Belum Dimulai', Keterangan: 'Belum Dimulai | Sedang Berjalan | Selesai | Ditunda. Default: Belum Dimulai.' },
        { 'Nama Kolom': 'Petugas', Status: 'Opsional', Contoh: 'Budi Hermawan', Keterangan: 'Nama penanggung jawab (PIC) tugas.' },
        { 'Nama Kolom': 'Tanggal Mulai', Status: 'Opsional', Contoh: '2026-07-20', Keterangan: 'Format YYYY-MM-DD.' },
        { 'Nama Kolom': 'Tenggat Waktu', Status: 'Opsional', Contoh: '2026-07-25', Keterangan: 'Format YYYY-MM-DD (dipakai untuk deteksi overdue di Dashboard).' },
        { 'Nama Kolom': 'Prioritas', Status: 'Opsional', Contoh: 'Tinggi', Keterangan: 'Rendah | Sedang | Tinggi | Urgent. Default: Sedang.' },
        { 'Nama Kolom': 'Kategori', Status: 'Opsional', Contoh: 'Fixed Asset', Keterangan: 'Umum | Fixed Asset | Satwa | CCTV | Museum. Default: Umum.' },
        { 'Nama Kolom': 'Lampiran GDrive', Status: 'Opsional', Contoh: 'https://drive.google.com/...', Keterangan: 'Tautan dokumen pendukung di Google Drive.' },
        { 'Nama Kolom': 'Nama Lampiran', Status: 'Opsional', Contoh: 'Berita Acara Opname.pdf', Keterangan: 'Label nama file lampiran.' },
        { 'Nama Kolom': 'Catatan', Status: 'Opsional', Contoh: 'Koordinasi dengan admin ruangan', Keterangan: 'Catatan tambahan progres tugas.' }
      ],
      sample: [
        {
          Judul: 'Stock Opname Aset Office Lantai 3',
          Deskripsi: 'Verifikasi fisik dan penempelan QR seluruh aset ruangan di Lantai 3',
          Status: 'Belum Dimulai',
          Petugas: 'Budi Hermawan',
          'Tanggal Mulai': '2026-07-20',
          'Tenggat Waktu': '2026-07-25',
          Prioritas: 'Tinggi',
          Kategori: 'Fixed Asset',
          'Lampiran GDrive': '',
          'Nama Lampiran': '',
          Catatan: 'Koordinasikan jadwal akses ruangan terlebih dahulu'
        },
        {
          Judul: 'Pemberian Vaksin Harimau Sumatera',
          Deskripsi: 'Pemberian vaksinasi rabies dan vitamin tahunan',
          Status: 'Sedang Berjalan',
          Petugas: 'drh. Rini Amalia',
          'Tanggal Mulai': '2026-07-16',
          'Tenggat Waktu': '2026-07-18',
          Prioritas: 'Urgent',
          Kategori: 'Satwa',
          'Lampiran GDrive': '',
          'Nama Lampiran': '',
          Catatan: 'Pastikan tim pawang mendampingi penuh'
        }
      ]
    },
    animals: {
      title: 'Aset Satwa',
      fileSlug: 'animals',
      headers: [
        'Nama Satwa',
        'Nama Latin',
        'Jenis',
        'Lokasi',
        'Detail Lokasi',
        'Jenis Kelamin',
        'Kondisi Kesehatan',
        'Panggilan / Kode Khusus',
        'Foto Satwa',
        'Keterangan'
      ],
      mapping: {
        'Nama Satwa': 'name',
        Nama: 'name',
        'Nama Latin': 'latinName',
        Jenis: 'type',
        'Jenis Satwa': 'type',
        Lokasi: 'location',
        'Detail Lokasi': 'locationDetail',
        'Detail Kandang': 'locationDetail',
        'Jenis Kelamin': 'gender',
        'Kondisi Kesehatan': 'healthStatus',
        Kondisi: 'healthStatus',
        'Panggilan / Kode Khusus': 'nicknameOrCode',
        'Nama Panggilan / Kode Khusus': 'nicknameOrCode',
        'Nama Panggilan': 'nicknameOrCode',
        'Kode Khusus': 'nicknameOrCode',
        'Foto Satwa': 'photoUrl',
        'URL Foto': 'photoUrl',
        Keterangan: 'notes',
        Catatan: 'notes'
      },
      defaults: {
        latinName: '-',
        type: 'Aves',
        location: 'Taman Burung',
        locationDetail: '',
        gender: 'Belum Teridentifikasi',
        healthStatus: 'Sehat',
        nicknameOrCode: '',
        photoUrl: '',
        notes: ''
      },
      required: ['Nama Satwa', 'Nama Latin', 'Jenis', 'Lokasi'],
      guidance: [
        { 'Nama Kolom': 'Nama Satwa', Status: 'Wajib', Contoh: 'Elang Bondol', Keterangan: 'Nama umum / lokal satwa.' },
        { 'Nama Kolom': 'Nama Latin', Status: 'Wajib', Contoh: 'Haliastur indus', Keterangan: 'Nama ilmiah / spesies satwa.' },
        { 'Nama Kolom': 'Jenis', Status: 'Wajib', Contoh: 'Aves', Keterangan: 'Aves | Reptil | Pisces | Amfibi | Mamalia.' },
        { 'Nama Kolom': 'Lokasi', Status: 'Wajib', Contoh: 'Taman Burung', Keterangan: 'Lokasi penempatan satwa di kawasan TMII.' },
        { 'Nama Kolom': 'Detail Lokasi', Status: 'Opsional', Contoh: 'Kandang Kubah Timur', Keterangan: 'Kandang, zona, atau area spesifik.' },
        { 'Nama Kolom': 'Jenis Kelamin', Status: 'Opsional', Contoh: 'Jantan', Keterangan: 'Jantan | Betina | Belum Teridentifikasi.' },
        { 'Nama Kolom': 'Kondisi Kesehatan', Status: 'Opsional', Contoh: 'Sehat', Keterangan: 'Sehat | Dalam Perawatan | Sakit | Karantina.' },
        { 'Nama Kolom': 'Panggilan / Kode Khusus', Status: 'Opsional', Contoh: 'EB-01', Keterangan: 'Identitas panggilan atau kode ring/chip.' },
        { 'Nama Kolom': 'Foto Satwa', Status: 'Opsional', Contoh: 'https://...', Keterangan: 'URL foto dokumentasi satwa.' },
        { 'Nama Kolom': 'Keterangan', Status: 'Opsional', Contoh: 'Aktif dan merespons pelatih', Keterangan: 'Catatan perawatan tambahan.' }
      ],
      sample: [
        {
          'Nama Satwa': 'Elang Bondol',
          'Nama Latin': 'Haliastur indus',
          Jenis: 'Aves',
          Lokasi: 'Taman Burung',
          'Detail Lokasi': 'Kandang Kubah Timur',
          'Jenis Kelamin': 'Jantan',
          'Kondisi Kesehatan': 'Sehat',
          'Panggilan / Kode Khusus': 'EB-01',
          'Foto Satwa': '',
          Keterangan: 'Aktif dan merespons pelatih'
        },
        {
          'Nama Satwa': 'Gajah Sumatera',
          'Nama Latin': 'Elephas maximus sumatranus',
          Jenis: 'Mamalia',
          Lokasi: 'Taman Satwa',
          'Detail Lokasi': 'Area Paddock Utama',
          'Jenis Kelamin': 'Betina',
          'Kondisi Kesehatan': 'Sehat',
          'Panggilan / Kode Khusus': 'Bimo',
          'Foto Satwa': '',
          Keterangan: 'Rutin diberi nutrisi serat tinggi'
        }
      ]
    },
    cctv: {
      title: 'Kamera CCTV',
      fileSlug: 'cctv',
      headers: [
        'Kode',
        'Nama Kamera',
        'Merek Perangkat',
        'Lokasi Pemasangan',
        'IP Address',
        'Status Keaktifan',
        'Pemeliharaan Terakhir',
        'Foto CCTV',
        'Catatan'
      ],
      mapping: {
        Kode: 'code',
        'Kode Kamera': 'code',
        'Nama Kamera': 'name',
        Nama: 'name',
        'Merek Perangkat': 'brand',
        Merek: 'brand',
        Merk: 'brand',
        'Lokasi Pemasangan': 'location',
        Lokasi: 'location',
        'IP Address': 'ipAddress',
        IP: 'ipAddress',
        'Status Keaktifan': 'status',
        Status: 'status',
        'Pemeliharaan Terakhir': 'lastMaintenance',
        'Terakhir Pemeliharaan': 'lastMaintenance',
        'Terakhir Servis': 'lastMaintenance',
        'Foto CCTV': 'photoUrl',
        'URL Foto': 'photoUrl',
        Catatan: 'notes',
        Keterangan: 'notes'
      },
      defaults: {
        status: 'Aktif',
        brand: 'HikVision',
        location: 'Kawasan',
        ipAddress: '192.168.1.1',
        lastMaintenance: '',
        photoUrl: '',
        notes: ''
      },
      required: ['Kode', 'Nama Kamera'],
      guidance: [
        { 'Nama Kolom': 'Kode', Status: 'Wajib', Contoh: 'TMII-CCTV-045', Keterangan: 'Kode unik kamera keamanan.' },
        { 'Nama Kolom': 'Nama Kamera', Status: 'Wajib', Contoh: 'Kamera Dome Gate 3 Masuk', Keterangan: 'Nama titik kamera CCTV.' },
        { 'Nama Kolom': 'Merek Perangkat', Status: 'Opsional', Contoh: 'Dahua 4MP', Keterangan: 'Merek dan tipe perangkat kamera.' },
        { 'Nama Kolom': 'Lokasi Pemasangan', Status: 'Opsional', Contoh: 'Pintu Masuk Utama Gate 3', Keterangan: 'Area atau gedung lokasi pemasangan.' },
        { 'Nama Kolom': 'IP Address', Status: 'Opsional', Contoh: '10.20.14.45', Keterangan: 'Alamat IP jaringan kamera.' },
        { 'Nama Kolom': 'Status Keaktifan', Status: 'Opsional', Contoh: 'Aktif', Keterangan: 'Aktif | Mati | Rusak | Perbaikan. Default: Aktif.' },
        { 'Nama Kolom': 'Pemeliharaan Terakhir', Status: 'Opsional', Contoh: '2026-05-12', Keterangan: 'Format YYYY-MM-DD.' },
        { 'Nama Kolom': 'Foto CCTV', Status: 'Opsional', Contoh: 'https://...', Keterangan: 'URL foto titik pemasangan.' },
        { 'Nama Kolom': 'Catatan', Status: 'Opsional', Contoh: 'Koneksi FO lancar', Keterangan: 'Catatan teknis tambahan.' }
      ],
      sample: [
        {
          Kode: 'TMII-CCTV-045',
          'Nama Kamera': 'Kamera Dome Gate 3 Masuk',
          'Merek Perangkat': 'Dahua 4MP',
          'Lokasi Pemasangan': 'Pintu Masuk Utama Gate 3',
          'IP Address': '10.20.14.45',
          'Status Keaktifan': 'Aktif',
          'Pemeliharaan Terakhir': '2026-05-12',
          'Foto CCTV': '',
          Catatan: 'Koneksi FO lancar, lensa sudah dibersihkan'
        },
        {
          Kode: 'TMII-CCTV-046',
          'Nama Kamera': 'Kamera PTZ Parkir Keong Mas',
          'Merek Perangkat': 'HikVision PTZ 360',
          'Lokasi Pemasangan': 'Area Parkir Barat Keong Mas',
          'IP Address': '10.20.15.12',
          'Status Keaktifan': 'Rusak',
          'Pemeliharaan Terakhir': '2026-04-10',
          'Foto CCTV': '',
          Catatan: 'Motor penggerak PTZ macet, menunggu suku cadang pengganti'
        }
      ]
    },
    mep: {
      title: 'Sistem MEP',
      fileSlug: 'mep',
      headers: ['Kode', 'Nama Peralatan', 'Kategori', 'Lokasi', 'Merek', 'Kapasitas', 'Status', 'Frekuensi Pemeliharaan', 'Terakhir Servis', 'Servis Berikutnya', 'Foto Peralatan', 'Catatan'],
      mapping: {
        Kode: 'code',
        'Nama Peralatan': 'name',
        Kategori: 'category',
        Lokasi: 'location',
        Merek: 'brand',
        Kapasitas: 'capacity',
        Status: 'status',
        'Frekuensi Pemeliharaan': 'maintenanceFrequency',
        'Terakhir Servis': 'lastMaintenance',
        'Servis Berikutnya': 'nextMaintenance',
        'Foto Peralatan': 'photoUrl',
        Catatan: 'notes'
      },
      defaults: {
        category: 'Electrical',
        status: 'Normal',
        maintenanceFrequency: 'Bulanan',
        brand: '-',
        location: 'Kawasan',
        capacity: '-',
        lastMaintenance: '',
        nextMaintenance: '',
        photoUrl: '',
        notes: ''
      },
      required: ['Kode', 'Nama Peralatan', 'Kategori'],
      guidance: [
        { 'Nama Kolom': 'Kode', Status: 'Wajib', Contoh: 'TMII-MEP-011', Keterangan: 'Kode unik peralatan.' },
        { 'Nama Kolom': 'Nama Peralatan', Status: 'Wajib', Contoh: 'Genset Cadangan Utama 500kVA', Keterangan: 'Nama unit peralatan.' },
        { 'Nama Kolom': 'Kategori', Status: 'Wajib', Contoh: 'Electrical', Keterangan: 'Mechanical | Electrical | Plumbing.' }
      ],
      sample: [
        {
          Kode: 'TMII-MEP-011',
          'Nama Peralatan': 'Genset Cadangan Utama 500kVA',
          Kategori: 'Electrical',
          Lokasi: 'Gedung Utilitas Sentral',
          Merek: 'Cummins Power',
          Kapasitas: '500 kVA',
          Status: 'Normal',
          'Frekuensi Pemeliharaan': 'Bulanan',
          'Terakhir Servis': '2026-07-01',
          'Servis Berikutnya': '2026-08-01',
          'Foto Peralatan': '',
          Catatan: 'Oli mesin dan filter solar baru diganti'
        }
      ]
    },
    museum: {
      title: 'Koleksi',
      fileSlug: 'koleksi',
      headers: [
        'No Registrasi',
        'Nama Koleksi',
        'Kategori',
        'TMII Museum',
        'Asal Daerah',
        'Bahan',
        'Dimensi Fisik',
        'Kondisi Fisik',
        'Lampiran GDrive',
        'Deskripsi'
      ],
      mapping: {
        'No Registrasi': 'registerNo',
        'Identitas Koleksi': 'registerNo',
        'No Register': 'registerNo',
        'Nama Koleksi': 'name',
        'Nama Objek': 'name',
        Nama: 'name',
        Kategori: 'category',
        'TMII Museum': 'museumName',
        'Nama Museum': 'museumName',
        Museum: 'museumName',
        Lokasi: 'museumName',
        'Asal Daerah': 'origin',
        'Asal-Usul': 'origin',
        Asal: 'origin',
        Bahan: 'material',
        Material: 'material',
        'Dimensi Fisik': 'dimension',
        Dimensi: 'dimension',
        'Kondisi Fisik': 'condition',
        Kondisi: 'condition',
        'Lampiran GDrive': 'driveFileUrl',
        'Link GDrive': 'driveFileUrl',
        Deskripsi: 'description',
        Keterangan: 'description'
      },
      defaults: {
        condition: 'Utuh',
        category: 'Etnografi',
        museumName: 'Museum Indonesia',
        origin: 'Nusantara',
        material: 'Kayu',
        dimension: 'Sedang',
        driveFileUrl: '',
        description: ''
      },
      required: ['No Registrasi', 'Nama Koleksi', 'TMII Museum'],
      guidance: [
        { 'Nama Kolom': 'No Registrasi', Status: 'Wajib', Contoh: 'TMII-KOL-034', Keterangan: 'Nomor registrasi / inventaris unik koleksi.' },
        { 'Nama Kolom': 'Nama Koleksi', Status: 'Wajib', Contoh: 'Keris Kuno Brojol Pamor Ron Genduru', Keterangan: 'Nama objek koleksi.' },
        { 'Nama Kolom': 'Kategori', Status: 'Opsional', Contoh: 'Senjata Tradisional', Keterangan: 'Jenis / klasifikasi koleksi (Etnografi, Arkeologi, dsb).' },
        { 'Nama Kolom': 'TMII Museum', Status: 'Wajib', Contoh: 'Museum Pusaka TMII', Keterangan: 'Museum / anjungan tempat penyimpanan koleksi.' },
        { 'Nama Kolom': 'Asal Daerah', Status: 'Opsional', Contoh: 'Surakarta, Jawa Tengah', Keterangan: 'Asal-usul geografis atau budaya koleksi.' },
        { 'Nama Kolom': 'Bahan', Status: 'Opsional', Contoh: 'Besi, nikel, kayu jati', Keterangan: 'Material penyusun objek.' },
        { 'Nama Kolom': 'Dimensi Fisik', Status: 'Opsional', Contoh: 'Panjang 48cm', Keterangan: 'Ukuran panjang, lebar, tinggi, atau berat.' },
        { 'Nama Kolom': 'Kondisi Fisik', Status: 'Opsional', Contoh: 'Utuh', Keterangan: 'Utuh | Rusak Sebagian | Rusak Parah. Default: Utuh.' },
        { 'Nama Kolom': 'Lampiran GDrive', Status: 'Opsional', Contoh: 'https://drive.google.com/...', Keterangan: 'Tautan dokumen/foto pendukung di Google Drive.' },
        { 'Nama Kolom': 'Deskripsi', Status: 'Opsional', Contoh: 'Terawat di ruang pamer utama', Keterangan: 'Catatan sejarah atau kondisi rinci koleksi.' }
      ],
      sample: [
        {
          'No Registrasi': 'TMII-KOL-034',
          'Nama Koleksi': 'Keris Kuno Brojol Pamor Ron Genduru',
          Kategori: 'Senjata Tradisional',
          'TMII Museum': 'Museum Pusaka TMII',
          'Asal Daerah': 'Surakarta, Jawa Tengah',
          Bahan: 'Besi meteorit, nikel, kayu jati wulan',
          'Dimensi Fisik': 'Panjang bilah 37cm, total 48cm',
          'Kondisi Fisik': 'Utuh',
          'Lampiran GDrive': '',
          Deskripsi: 'Warangka gayaman Surakarta jati kuno, terawat dilapisi minyak khusus keris'
        },
        {
          'No Registrasi': 'TMII-KOL-035',
          'Nama Koleksi': 'Arca Ganesha Batu Abad 14',
          Kategori: 'Arkeologi',
          'TMII Museum': 'Museum Indonesia',
          'Asal Daerah': 'Trowulan, Jawa Timur',
          Bahan: 'Batu andesit vulkanik',
          'Dimensi Fisik': 'Tinggi 65cm, Lebar 42cm',
          'Kondisi Fisik': 'Rusak Sebagian',
          'Lampiran GDrive': '',
          Deskripsi: 'Bagian belalai bawah mengalami sedikit korosi termakan usia, terpajang di ruang pamer utama'
        }
      ]
    }
  };

  const currentConfig = config[type];

  const handleSelectFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet(currentConfig.sample, { header: currentConfig.headers });
    const maxLens = currentConfig.headers.map(h => Math.max(h.length + 5, 16));
    ws['!cols'] = maxLens.map(l => ({ wch: l }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Template_${currentConfig.title.replace(/\s+/g, '_').slice(0, 22)}`);

    if (currentConfig.guidance && currentConfig.guidance.length > 0) {
      const wsGuide = XLSX.utils.json_to_sheet(currentConfig.guidance);
      wsGuide['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 32 }, { wch: 62 }];
      XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk_Kolom');
    }

    XLSX.writeFile(wb, `Template_Import_${currentConfig.fileSlug}.xlsx`);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleReset = () => {
    setFileName('');
    setParsedRows([]);
    setValidationErrors([]);
    setSuccessCount(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processFile = (file: File) => {
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const dotIdx = file.name.lastIndexOf('.');
    const fileExt = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';

    if (!validExtensions.includes(fileExt)) {
      setValidationErrors(['Format file tidak didukung. Harap unggah file Excel (.xlsx, .xls) atau CSV (.csv).']);
      return;
    }

    setFileName(file.name);
    setValidationErrors([]);
    setSuccessCount(null);

    const reader = new FileReader();
    reader.onload = e => {
      try {
        const buffer = e.target?.result;
        const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' }) as any[];
        if (rawRows.length === 0) {
          setValidationErrors(['File kosong atau tidak memiliki baris data.']);
          return;
        }

        const parsedHeaders = Object.keys(rawRows[0]);
        const cleanHeaderMap: Record<string, string> = {};
        parsedHeaders.forEach(ph => {
          const trimmed = ph.trim();
          if (currentConfig.mapping[trimmed]) {
            cleanHeaderMap[ph] = currentConfig.mapping[trimmed];
          } else {
            const normPh = normalizeHeaderStr(trimmed);
            for (const [mHeader, mKey] of Object.entries(currentConfig.mapping)) {
              if (normalizeHeaderStr(mHeader) === normPh) {
                cleanHeaderMap[ph] = mKey;
                break;
              }
            }
          }
        });

        const presentDbKeys = new Set(Object.values(cleanHeaderMap));
        const missingCritical = currentConfig.required.filter(reqHeader => {
          const targetDbKey = currentConfig.mapping[reqHeader];
          return !presentDbKeys.has(targetDbKey);
        });

        if (missingCritical.length > 0) {
          setValidationErrors([
            `Kolom wajib tidak ditemukan: [${missingCritical.join(', ')}]. Silakan unduh dan gunakan template terbaru.`
          ]);
          return;
        }

        const errorsList: string[] = [];
        const validMappedRows = rawRows.map((rawRow, index) => {
          const mappedRow: any = {};
          const rowNum = index + 2;

          Object.entries(rawRow).forEach(([excelHeader, rawVal]) => {
            const dbKey = cleanHeaderMap[excelHeader];
            if (!dbKey) return;

            if (dbKey === 'acquisitionCost' || dbKey === 'salvageValue') {
              mappedRow[dbKey] = formatToNumber(rawVal);
            } else if (dbKey === 'isTagged') {
              const parsedBool = normalizeTaggingBoolean(rawVal);
              if (parsedBool !== undefined) {
                mappedRow.isTagged = parsedBool;
              }
            } else if (
              dbKey === 'acquisitionDate' ||
              dbKey === 'lastMaintenance' ||
              dbKey === 'nextMaintenance' ||
              dbKey === 'idleSince' ||
              dbKey === 'startDate' ||
              dbKey === 'dueDate'
            ) {
              mappedRow[dbKey] = formatToIsoDate(rawVal);
            } else if (rawVal instanceof Date) {
              mappedRow[dbKey] = formatToIsoDate(rawVal);
            } else if (rawVal !== undefined && rawVal !== null) {
              mappedRow[dbKey] = String(rawVal).trim();
            }
          });

          currentConfig.required.forEach(reqHeader => {
            const dbKey = currentConfig.mapping[reqHeader];
            if (!mappedRow[dbKey]) {
              errorsList.push(`Baris ${rowNum}: Kolom wajib "${reqHeader}" kosong.`);
            }
          });

          if (type === 'fixed-assets') {
            if (mappedRow.portfolioStatus) {
              const normalized = normalizePortfolioStatus(String(mappedRow.portfolioStatus));
              mappedRow.portfolioStatus = normalized || 'C';
            }
            if (mappedRow.assetClassPer51) {
              const normalized = normalizeAssetClass(String(mappedRow.assetClassPer51));
              mappedRow.assetClassPer51 = normalized || 'Mesin & Peralatan';
            }
            if (mappedRow.disposalStage) {
              mappedRow.disposalStage = normalizeDisposalStage(String(mappedRow.disposalStage));
            }
            if (mappedRow.condition) {
              mappedRow.condition = matchEnumCaseInsensitive(
                String(mappedRow.condition),
                ['Baik', 'Rusak Ringan', 'Rusak Berat', 'Demolished'],
                'Baik'
              );
            }
            if (mappedRow.status) {
              mappedRow.status = matchEnumCaseInsensitive(
                String(mappedRow.status),
                ['Aktif', 'Non-Aktif', 'Diperbaiki', 'Dihapuskan'],
                'Aktif'
              );
            }
            if (mappedRow.depreciationMethod) {
              mappedRow.depreciationMethod = matchEnumCaseInsensitive(
                String(mappedRow.depreciationMethod),
                ['Garis Lurus', 'Saldo Menurun', 'Tidak Disusutkan'],
                'Garis Lurus'
              );
            }
            if (mappedRow.classification) {
              mappedRow.classification = matchEnumCaseInsensitive(
                String(mappedRow.classification),
                ['Aset', 'LVA'],
                'Aset'
              );
            }
            // Auto-sync Kode 1 LVA rule with Aset / LVA classification
            const lowerOwn = String(mappedRow.ownership || '').toLowerCase();
            if (mappedRow.classification === 'LVA' && !lowerOwn) {
              mappedRow.ownership = 'Low Value Assets';
            } else if ((lowerOwn.includes('low value') || lowerOwn === 'lva') && !mappedRow.classification) {
              mappedRow.classification = 'LVA';
            }
            // Handle combined "Lokasi - Ruangan" exported from CSV if room wasn't provided separately
            if (mappedRow.location && !mappedRow.room && String(mappedRow.location).includes(' - ')) {
              const parts = String(mappedRow.location).split(' - ');
              if (parts.length >= 2) {
                mappedRow.location = parts[0].trim();
                mappedRow.room = parts.slice(1).join(' - ').trim();
              }
            }
          }

          if (type === 'tasks') {
            if (mappedRow.priority) {
              mappedRow.priority = matchEnumCaseInsensitive(
                String(mappedRow.priority),
                ['Rendah', 'Sedang', 'Tinggi', 'Urgent'],
                'Sedang'
              );
            }
            if (mappedRow.status) {
              mappedRow.status = matchEnumCaseInsensitive(
                String(mappedRow.status),
                ['Belum Dimulai', 'Sedang Berjalan', 'Selesai', 'Ditunda'],
                'Belum Dimulai'
              );
            }
            if (mappedRow.category) {
              const catRaw = String(mappedRow.category).trim();
              if (catRaw.toLowerCase() === 'koleksi') {
                mappedRow.category = 'Museum';
              } else {
                mappedRow.category = matchEnumCaseInsensitive(
                  catRaw,
                  ['Umum', 'Fixed Asset', 'Satwa', 'CCTV', 'MEP', 'Museum'],
                  'Umum'
                );
              }
            }
          }

          if (type === 'animals') {
            if (mappedRow.type) {
              mappedRow.type = matchEnumCaseInsensitive(
                String(mappedRow.type),
                ['Aves', 'Reptil', 'Pisces', 'Amfibi', 'Mamalia'],
                'Aves'
              );
            }
            if (mappedRow.gender) {
              mappedRow.gender = matchEnumCaseInsensitive(
                String(mappedRow.gender),
                ['Jantan', 'Betina', 'Belum Teridentifikasi'],
                'Belum Teridentifikasi'
              );
            }
            if (mappedRow.healthStatus) {
              mappedRow.healthStatus = matchEnumCaseInsensitive(
                String(mappedRow.healthStatus),
                ['Sehat', 'Dalam Perawatan', 'Sakit', 'Karantina'],
                'Sehat'
              );
            }
          }

          if (type === 'cctv' && mappedRow.status) {
            mappedRow.status = matchEnumCaseInsensitive(
              String(mappedRow.status),
              ['Aktif', 'Mati', 'Rusak', 'Perbaikan'],
              'Aktif'
            );
          }

          if (type === 'mep') {
            if (mappedRow.category) {
              mappedRow.category = matchEnumCaseInsensitive(
                String(mappedRow.category),
                ['Mechanical', 'Electrical', 'Plumbing'],
                'Electrical'
              );
            }
            if (mappedRow.status) {
              mappedRow.status = matchEnumCaseInsensitive(
                String(mappedRow.status),
                ['Normal', 'Bermasalah', 'Mati Total', 'Service'],
                'Normal'
              );
            }
            if (mappedRow.maintenanceFrequency) {
              mappedRow.maintenanceFrequency = matchEnumCaseInsensitive(
                String(mappedRow.maintenanceFrequency),
                ['Mingguan', 'Bulanan', 'Triwulanan', 'Tahunan'],
                'Bulanan'
              );
            }
          }

          if (type === 'museum' && mappedRow.condition) {
            mappedRow.condition = matchEnumCaseInsensitive(
              String(mappedRow.condition),
              ['Utuh', 'Rusak Sebagian', 'Rusak Parah'],
              'Utuh'
            );
          }

          return {
            ...currentConfig.defaults,
            ...Object.fromEntries(
              Object.entries(mappedRow).filter(([_, v]) => v !== undefined && v !== '')
            )
          };
        });

        setValidationErrors(errorsList);
        setParsedRows(validMappedRows);
      } catch (err: any) {
        console.error(err);
        setValidationErrors([`Gagal mengurai file Excel: ${err.message}`]);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImportSubmit = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    setValidationErrors([]);

    try {
      await onImport(parsedRows);
      setSuccessCount(parsedRows.length);
      setParsedRows([]);
    } catch (err: any) {
      setValidationErrors([`Terjadi kesalahan saat mengunggah data: ${err?.message || 'Coba ulangi kembali.'}`]);
    } finally {
      setImporting(false);
    }
  };

  const formatPreviewCell = (dbKey: string, val: any) => {
    if (dbKey === 'isTagged') {
      return val ? 'Sudah Ter-tag' : 'Belum Ter-tag';
    }
    if (dbKey === 'portfolioStatus' && val) {
      return `Status ${val}`;
    }
    if ((dbKey === 'acquisitionCost' || dbKey === 'salvageValue') && val !== undefined && val !== '') {
      return `Rp ${Number(val).toLocaleString('id-ID')}`;
    }
    if (val === undefined || val === '') {
      return <span className="text-slate-300">-</span>;
    }
    return String(val);
  };

  const previewHeaders = currentConfig.headers.slice(0, 7);

  return (
    <div className="bg-white rounded-[28px] border border-slate-200/60 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.015)] space-y-6" id="import-data-panel">
      {/* Top Bar */}
      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#007AFF]/10 text-[#007AFF] rounded-2xl">
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Import Data {currentConfig.title}</h3>
            <p className="text-xs text-slate-400">
              Template terbaru selaras dengan {currentConfig.headers.length} kolom tabel saat ini
            </p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer"
          >
            Tutup
          </button>
        )}
      </div>

      {successCount !== null ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="py-8 text-center space-y-4 max-w-md mx-auto"
        >
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <Check size={28} className="stroke-[2.5]" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-slate-900 text-base">Berhasil Mengimpor Data!</h4>
            <p className="text-xs text-slate-500 font-medium">
              Sebanyak <span className="font-black text-emerald-600 text-sm">{successCount}</span> baris data berhasil ditambahkan ke database Firebase Firestore Anda.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-5 py-2.5 rounded-xl transition-all cursor-pointer"
          >
            Impor File Baru
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upload Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#F4F5FA] rounded-2xl p-4 border border-slate-150 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Langkah 1</span>
                <span className="text-xs font-bold text-slate-800 mt-1 block truncate">
                  Unduh Template ({currentConfig.headers.length} Kolom)
                </span>
              </div>
              <button
                onClick={handleDownloadTemplate}
                className="bg-[#007AFF] hover:bg-[#0062CC] text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
              >
                <Download size={14} />
                <span>Unduh</span>
              </button>
            </div>

            <button
              onClick={() => setShowInstructions(!showInstructions)}
              className="text-xs text-[#007AFF] hover:underline font-bold flex items-center gap-1.5 px-1 cursor-pointer"
            >
              <HelpCircle size={14} />
              <span>{showInstructions ? 'Sembunyikan' : 'Lihat'} panduan format kolom</span>
            </button>

            <AnimatePresence>
              {showInstructions && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-slate-50 rounded-2xl p-4 border border-slate-200/50 text-xs text-slate-600 space-y-3 overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-800">Format Kolom ({currentConfig.headers.length} Kolom):</p>
                    <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full shrink-0">
                      Template Resmi
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[11px]">
                    <div className="bg-red-50/70 border border-red-100 rounded-xl p-2.5">
                      <span className="font-bold text-red-800 block mb-1">Kolom Wajib Diisi:</span>
                      <div className="flex flex-wrap gap-1">
                        {currentConfig.required.map((req, i) => (
                          <span key={i} className="bg-white border border-red-200 text-red-700 font-bold px-2 py-0.5 rounded-md text-[10px]">
                            {req} *
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 space-y-1">
                      <span className="font-bold text-slate-700 block mb-1">Urutan Kolom Tabel:</span>
                      <p className="text-slate-600 text-[10px] leading-relaxed">
                        {currentConfig.headers.join(', ')}
                      </p>
                    </div>

                    <ul className="list-disc pl-4 space-y-1 text-[10px] text-slate-500 font-medium">
                      <li>File template Excel sudah dilengkapi sheet <span className="font-bold text-slate-700">&ldquo;Petunjuk_Kolom&rdquo;</span> berisi aturan dan contoh nilai setiap kolom.</li>
                      <li>Kolom opsional yang kosong otomatis diisi nilai default valid oleh sistem.</li>
                      <li>Mendukung upload ulang file hasil Export CSV/Excel dari tabel aplikasi.</li>
                      <li>Format tanggal yang didukung: <code className="bg-slate-200/70 px-1 py-0.5 rounded text-slate-800">YYYY-MM-DD</code> atau format tanggal Excel.</li>
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {fileName ? (
              <div className="p-5 border-2 border-[#007AFF] bg-[#007AFF]/5 rounded-2xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 bg-[#007AFF]/10 text-[#007AFF] rounded-xl shrink-0">
                    <FileText size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{fileName}</p>
                    <p className="text-[10px] text-slate-400 font-bold tracking-wider mt-0.5">FILE SIAP DIPROSES</p>
                  </div>
                </div>
                <button
                  onClick={handleReset}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  title="Hapus file"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ) : (
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={handleSelectFileClick}
                className={`border-2 border-dashed rounded-[24px] p-8 text-center space-y-3 cursor-pointer transition-all ${
                  dragActive
                    ? 'border-[#007AFF] bg-[#007AFF]/5'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100/70 hover:border-slate-300'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />
                <div className="w-12 h-12 bg-white border border-slate-200 shadow-xs rounded-2xl flex items-center justify-center mx-auto text-slate-400">
                  <Upload size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Tarik &amp; lepas file Anda di sini</p>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">Atau klik untuk memilih file Excel / CSV</p>
                </div>
              </div>
            )}

            {validationErrors.length > 0 && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-xs text-red-700 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-red-900">
                  <AlertCircle size={16} className="text-red-600" />
                  <span>Kesalahan Validasi Data ({validationErrors.length})</span>
                </div>
                <div className="max-h-32 overflow-y-auto text-[10px] space-y-1 pr-1 leading-relaxed">
                  {validationErrors.map((err, i) => (
                    <div key={i}>&bull; {err}</div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Preview Column */}
          <div className="lg:col-span-7 bg-slate-50/50 border border-slate-200/60 rounded-[24px] p-5 flex flex-col justify-between min-h-[300px]">
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-slate-900 text-xs">Preview Baris Data ({parsedRows.length})</h4>
                <p className="text-[11px] text-slate-400 font-medium">Pratinjau data terurai sebelum disimpan ke database</p>
              </div>

              {parsedRows.length > 0 ? (
                <div className="flex-1 overflow-x-auto overflow-y-auto max-h-[240px] my-3 border border-slate-150 rounded-xl bg-white">
                  <table className="w-full text-left border-collapse text-[11px] font-medium text-slate-700">
                    <thead className="bg-[#F4F5FA] border-b border-slate-200 font-bold text-slate-500 sticky top-0">
                      <tr>
                        {previewHeaders.map((h, i) => (
                          <th key={i} className="px-3 py-2 whitespace-nowrap">{h}</th>
                        ))}
                        {currentConfig.headers.length > previewHeaders.length && (
                          <th className="px-3 py-2 whitespace-nowrap text-slate-400 font-medium">
                            +{currentConfig.headers.length - previewHeaders.length} kolom lainnya
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          {previewHeaders.map((h, i) => {
                            const dbKey = currentConfig.mapping[h];
                            return (
                              <td key={i} className="px-3 py-2 truncate max-w-[160px] whitespace-nowrap">
                                {formatPreviewCell(dbKey, row[dbKey])}
                              </td>
                            );
                          })}
                          {currentConfig.headers.length > previewHeaders.length && (
                            <td className="px-3 py-2 text-slate-400 italic text-[10px]">
                              Lengkap
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400 text-xs space-y-2">
                  <Database size={24} className="text-slate-300 stroke-[1.5]" />
                  <p className="font-bold">Pratinjau Kosong</p>
                  <p className="text-[10px] text-slate-400 max-w-xs font-medium">Unggah berkas Excel/CSV berformat valid untuk melihat pratinjau tabel.</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 bg-white lg:bg-transparent -mx-5 -mb-5 p-5 lg:p-0 rounded-b-[24px]">
                <button
                  disabled={parsedRows.length === 0 || validationErrors.length > 0 || importing}
                  onClick={handleImportSubmit}
                  className="bg-[#007AFF] hover:bg-[#0062CC] text-white text-xs font-bold px-6 py-2.5 rounded-xl disabled:opacity-40 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {importing ? 'Sedang Menyimpan...' : 'Simpan Data ke Database'}
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
