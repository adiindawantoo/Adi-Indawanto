/**
 * Modul Standarisasi & Generator Otomatis Kode Aset TMII (7 Segmen)
 * Berdasarkan Buku Pedoman Standar Kodefikasi Aset Tetap - TMII 2026
 * Format: [Kode1][Kode2].[Kode3].[Kode4][Kode5].[Kode6]-[Kode7]
 * Contoh: BMN1.03.INF07.26-001
 */

import { ConfiguredLocation, ConfiguredCategory, DEFAULT_ASSET_LOCATIONS } from '../types';

// ============================================================================
// 1. KODE 1: KEPEMILIKAN ASET (3 KARAKTER)
// ============================================================================
export interface OwnershipRule {
  code: string;
  name: string;
  description: string;
}

export const ASSET_OWNERSHIP_RULES: OwnershipRule[] = [
  { code: 'BMN', name: 'Barang Milik Negara', description: 'Aset milik Kementerian Sekretariat Negara / Negara RI' },
  { code: 'TWC', name: 'PT Taman Wisata Candi', description: 'Aset kepemilikan PT Taman Wisata Candi Borobudur, Prambanan & Ratu Boko' },
  { code: 'BHV', name: 'PT Bhumi Visatanda Indonesia', description: 'Aset kepemilikan PT Bhumi Visatanda Indonesia (Pengelola Operasional TMII)' },
  { code: 'KEM', name: 'Kementrian', description: 'Aset milik Kementerian / Lembaga mitra di kawasan TMII' },
  { code: 'PRV', name: 'Pemerintah Provinsi', description: 'Aset milik Pemerintah Daerah / Anjungan Daerah Provinsi' },
  { code: 'MTR', name: 'Mitra / Vendor', description: 'Aset milik Mitra / Vendor di kawasan TMII' },
  { code: 'LVA', name: 'Low Value Assets', description: 'Pembelian aset di bawah threshold yang dilakukan oleh PT Bhumi Visatanda Indonesia atau PT TWC, namun secara fungsi masuk ke dalam aset' }
];

// ============================================================================
// 2. KODE 2: ZONA KAWASAN (1 DIGIT: 1 - 5)
// ============================================================================
export interface ZoneRule {
  code: string; // '1' .. '5'
  name: string; // 'Barat', 'Pusat', 'Selatan', 'Timur', 'Utara'
  regionName: string; // 'Wilayah Barat', etc.
  description: string;
}

export const ASSET_ZONE_RULES: ZoneRule[] = [
  { code: '1', name: 'Barat', regionName: 'Wilayah Barat', description: 'Zona Kawasan Barat TMII (1.01 s/d 1.40)' },
  { code: '2', name: 'Pusat', regionName: 'Wilayah Pusat', description: 'Zona Kawasan Pusat TMII (2.01 s/d 2.11)' },
  { code: '3', name: 'Selatan', regionName: 'Wilayah Selatan', description: 'Zona Kawasan Selatan TMII (3.01 s/d 3.22)' },
  { code: '4', name: 'Timur', regionName: 'Wilayah Timur', description: 'Zona Kawasan Timur TMII (4.01 s/d 4.25)' },
  { code: '5', name: 'Utara', regionName: 'Wilayah Utara', description: 'Zona Kawasan Utara TMII (5.01 s/d 5.27)' }
];

// ============================================================================
// 3. KODE 3: LOKASI ASET PER ZONA (2 DIGIT: 01 - 40)
// ============================================================================
export interface LocationMasterRule {
  zoneCode: string; // '1' .. '5'
  zoneName: string; // 'Barat', 'Pusat', 'Selatan', 'Timur', 'Utara'
  code: string; // 2 digit ('01' .. '40')
  name: string;
  combinedCode: string; // e.g. '1.03'
}

export const ASSET_LOCATION_RULES: LocationMasterRule[] = [
  // ZONA 1 - BARAT (40)
  { zoneCode: '1', zoneName: 'Barat', code: '01', name: 'Area Puri', combinedCode: '1.01' },
  { zoneCode: '1', zoneName: 'Barat', code: '02', name: 'Borobudur Mini', combinedCode: '1.02' },
  { zoneCode: '1', zoneName: 'Barat', code: '03', name: 'Candi Bentar', combinedCode: '1.03' },
  { zoneCode: '1', zoneName: 'Barat', code: '04', name: 'Contemporary Art Gallery', combinedCode: '1.04' },
  { zoneCode: '1', zoneName: 'Barat', code: '05', name: 'DKI Jakarta', combinedCode: '1.05' },
  { zoneCode: '1', zoneName: 'Barat', code: '06', name: 'Gedung Parkir Elevated', combinedCode: '1.06' },
  { zoneCode: '1', zoneName: 'Barat', code: '07', name: 'Kereta Gantung A', combinedCode: '1.07' },
  { zoneCode: '1', zoneName: 'Barat', code: '08', name: 'Kereta Gantung C', combinedCode: '1.08' },
  { zoneCode: '1', zoneName: 'Barat', code: '09', name: 'Lampung', combinedCode: '1.09' },
  { zoneCode: '1', zoneName: 'Barat', code: '10', name: 'Marketing Lounge', combinedCode: '1.10' },
  { zoneCode: '1', zoneName: 'Barat', code: '11', name: 'Merchandise', combinedCode: '1.11' },
  { zoneCode: '1', zoneName: 'Barat', code: '12', name: 'Museum Indonesia', combinedCode: '1.12' },
  { zoneCode: '1', zoneName: 'Barat', code: '13', name: 'Office Lantai 1', combinedCode: '1.13' },
  { zoneCode: '1', zoneName: 'Barat', code: '14', name: 'Office Lantai 2', combinedCode: '1.14' },
  { zoneCode: '1', zoneName: 'Barat', code: '15', name: 'Office Lantai 3', combinedCode: '1.15' },
  { zoneCode: '1', zoneName: 'Barat', code: '16', name: 'Parkir Barat', combinedCode: '1.16' },
  { zoneCode: '1', zoneName: 'Barat', code: '17', name: 'Pintu 1', combinedCode: '1.17' },
  { zoneCode: '1', zoneName: 'Barat', code: '18', name: 'Pintu 3', combinedCode: '1.18' },
  { zoneCode: '1', zoneName: 'Barat', code: '19', name: 'Pintu Pejalan Kaki', combinedCode: '1.19' },
  { zoneCode: '1', zoneName: 'Barat', code: '20', name: 'Plaza BPP', combinedCode: '1.20' },
  { zoneCode: '1', zoneName: 'Barat', code: '21', name: 'Plaza Gajah Mada', combinedCode: '1.21' },
  { zoneCode: '1', zoneName: 'Barat', code: '22', name: 'Plaza Keong Mas', combinedCode: '1.22' },
  { zoneCode: '1', zoneName: 'Barat', code: '23', name: 'Plaza Kori', combinedCode: '1.23' },
  { zoneCode: '1', zoneName: 'Barat', code: '24', name: 'Plaza Lokomotif', combinedCode: '1.24' },
  { zoneCode: '1', zoneName: 'Barat', code: '25', name: 'Plaza Sasono', combinedCode: '1.25' },
  { zoneCode: '1', zoneName: 'Barat', code: '26', name: 'Plaza Selatan', combinedCode: '1.26' },
  { zoneCode: '1', zoneName: 'Barat', code: '27', name: 'Plaza Utara', combinedCode: '1.27' },
  { zoneCode: '1', zoneName: 'Barat', code: '28', name: 'Pos Keamanan', combinedCode: '1.28' },
  { zoneCode: '1', zoneName: 'Barat', code: '29', name: 'Prasasti APEC', combinedCode: '1.29' },
  { zoneCode: '1', zoneName: 'Barat', code: '30', name: 'Sasana Kriya', combinedCode: '1.30' },
  { zoneCode: '1', zoneName: 'Barat', code: '31', name: 'Sasono Adiguno', combinedCode: '1.31' },
  { zoneCode: '1', zoneName: 'Barat', code: '32', name: 'Sasono Langen Budoyo', combinedCode: '1.32' },
  { zoneCode: '1', zoneName: 'Barat', code: '33', name: 'Sasono Manganti', combinedCode: '1.33' },
  { zoneCode: '1', zoneName: 'Barat', code: '34', name: 'Sasono Utomo', combinedCode: '1.34' },
  { zoneCode: '1', zoneName: 'Barat', code: '35', name: 'Teater Tanah Airku', combinedCode: '1.35' },
  { zoneCode: '1', zoneName: 'Barat', code: '36', name: 'Theater Keong Mas', combinedCode: '1.36' },
  { zoneCode: '1', zoneName: 'Barat', code: '37', name: 'Tourist Information Center', combinedCode: '1.37' },
  { zoneCode: '1', zoneName: 'Barat', code: '38', name: 'Trem Station', combinedCode: '1.38' },
  { zoneCode: '1', zoneName: 'Barat', code: '39', name: 'Tugu Api Pancasila', combinedCode: '1.39' },
  { zoneCode: '1', zoneName: 'Barat', code: '40', name: 'Pool Kendaraan', combinedCode: '1.40' },

  // ZONA 2 - PUSAT (11)
  { zoneCode: '2', zoneName: 'Pusat', code: '01', name: 'All Area TMII', combinedCode: '2.01' },
  { zoneCode: '2', zoneName: 'Pusat', code: '02', name: 'Ampiteater Jawadwipa', combinedCode: '2.02' },
  { zoneCode: '2', zoneName: 'Pusat', code: '03', name: 'Caping Gunung', combinedCode: '2.03' },
  { zoneCode: '2', zoneName: 'Pusat', code: '04', name: 'Community Center', combinedCode: '2.04' },
  { zoneCode: '2', zoneName: 'Pusat', code: '05', name: 'Dancing Fountain', combinedCode: '2.05' },
  { zoneCode: '2', zoneName: 'Pusat', code: '06', name: 'Kereta Gantung', combinedCode: '2.06' },
  { zoneCode: '2', zoneName: 'Pusat', code: '07', name: 'Menara Saujana', combinedCode: '2.07' },
  { zoneCode: '2', zoneName: 'Pusat', code: '08', name: 'Panggung Budaya', combinedCode: '2.08' },
  { zoneCode: '2', zoneName: 'Pusat', code: '09', name: 'Plaza Archipelago', combinedCode: '2.09' },
  { zoneCode: '2', zoneName: 'Pusat', code: '10', name: 'Plaza Malaka', combinedCode: '2.10' },
  { zoneCode: '2', zoneName: 'Pusat', code: '11', name: 'Plaza Promenade', combinedCode: '2.11' },

  // ZONA 3 - SELATAN (22)
  { zoneCode: '3', zoneName: 'Selatan', code: '01', name: 'Bali', combinedCode: '3.01' },
  { zoneCode: '3', zoneName: 'Selatan', code: '02', name: 'DI Yogyakarta', combinedCode: '3.02' },
  { zoneCode: '3', zoneName: 'Selatan', code: '03', name: 'Dunia Air Tawar', combinedCode: '3.03' },
  { zoneCode: '3', zoneName: 'Selatan', code: '04', name: 'Gereja Katholik', combinedCode: '3.04' },
  { zoneCode: '3', zoneName: 'Selatan', code: '05', name: 'Gereja Protestan', combinedCode: '3.05' },
  { zoneCode: '3', zoneName: 'Selatan', code: '06', name: 'Jawa Barat', combinedCode: '3.06' },
  { zoneCode: '3', zoneName: 'Selatan', code: '07', name: 'Jawa Tengah', combinedCode: '3.07' },
  { zoneCode: '3', zoneName: 'Selatan', code: '08', name: 'Jawa Timur', combinedCode: '3.08' },
  { zoneCode: '3', zoneName: 'Selatan', code: '09', name: 'Klenteng Konghucu', combinedCode: '3.09' },
  { zoneCode: '3', zoneName: 'Selatan', code: '10', name: 'Masjid', combinedCode: '3.10' },
  { zoneCode: '3', zoneName: 'Selatan', code: '11', name: 'Museum Asmat', combinedCode: '3.11' },
  { zoneCode: '3', zoneName: 'Selatan', code: '12', name: 'Museum Keprajuritan', combinedCode: '3.12' },
  { zoneCode: '3', zoneName: 'Selatan', code: '13', name: 'Museum Pusaka', combinedCode: '3.13' },
  { zoneCode: '3', zoneName: 'Selatan', code: '14', name: 'Museum Serangga', combinedCode: '3.14' },
  { zoneCode: '3', zoneName: 'Selatan', code: '15', name: 'Museum Transportasi', combinedCode: '3.15' },
  { zoneCode: '3', zoneName: 'Selatan', code: '16', name: 'Nusa Tenggara Barat', combinedCode: '3.16' },
  { zoneCode: '3', zoneName: 'Selatan', code: '17', name: 'Nusa Tenggara Timur', combinedCode: '3.17' },
  { zoneCode: '3', zoneName: 'Selatan', code: '18', name: 'Pura', combinedCode: '3.18' },
  { zoneCode: '3', zoneName: 'Selatan', code: '19', name: 'Sasana Adirasa', combinedCode: '3.19' },
  { zoneCode: '3', zoneName: 'Selatan', code: '20', name: 'Sulawesi Selatan', combinedCode: '3.20' },
  { zoneCode: '3', zoneName: 'Selatan', code: '21', name: 'Sulawesi Tenggara', combinedCode: '3.21' },
  { zoneCode: '3', zoneName: 'Selatan', code: '22', name: 'Taman Legenda', combinedCode: '3.22' },

  // ZONA 4 - TIMUR (25)
  { zoneCode: '4', zoneName: 'Timur', code: '01', name: 'Bangka Belitung', combinedCode: '4.01' },
  { zoneCode: '4', zoneName: 'Timur', code: '02', name: 'Banten', combinedCode: '4.02' },
  { zoneCode: '4', zoneName: 'Timur', code: '03', name: 'Hotel Desa Wisata', combinedCode: '4.03' },
  { zoneCode: '4', zoneName: 'Timur', code: '04', name: 'Indonesia Science Center', combinedCode: '4.04' },
  { zoneCode: '4', zoneName: 'Timur', code: '05', name: 'Istana Anak-Anak', combinedCode: '4.05' },
  { zoneCode: '4', zoneName: 'Timur', code: '06', name: 'Kayu Gedhe', combinedCode: '4.06' },
  { zoneCode: '4', zoneName: 'Timur', code: '07', name: 'Kereta Gantung B', combinedCode: '4.07' },
  { zoneCode: '4', zoneName: 'Timur', code: '08', name: 'Konservasi Burung', combinedCode: '4.08' },
  { zoneCode: '4', zoneName: 'Timur', code: '09', name: 'Maluku Utara', combinedCode: '4.09' },
  { zoneCode: '4', zoneName: 'Timur', code: '10', name: 'Masjid Sunan Kalijaga', combinedCode: '4.10' },
  { zoneCode: '4', zoneName: 'Timur', code: '11', name: 'Monumen Persahabatan KTT', combinedCode: '4.11' },
  { zoneCode: '4', zoneName: 'Timur', code: '12', name: 'Museum Batik', combinedCode: '4.12' },
  { zoneCode: '4', zoneName: 'Timur', code: '13', name: 'Museum Hakka', combinedCode: '4.13' },
  { zoneCode: '4', zoneName: 'Timur', code: '14', name: 'Museum Komodo & Reptil', combinedCode: '4.14' },
  { zoneCode: '4', zoneName: 'Timur', code: '15', name: 'Museum Listrik', combinedCode: '4.15' },
  { zoneCode: '4', zoneName: 'Timur', code: '16', name: 'Museum Minyak & Gas Bumi', combinedCode: '4.16' },
  { zoneCode: '4', zoneName: 'Timur', code: '17', name: 'Museum Perangko', combinedCode: '4.17' },
  { zoneCode: '4', zoneName: 'Timur', code: '18', name: 'Papua Barat', combinedCode: '4.18' },
  { zoneCode: '4', zoneName: 'Timur', code: '19', name: 'Pintu 4', combinedCode: '4.19' },
  { zoneCode: '4', zoneName: 'Timur', code: '20', name: 'Sulawesi Tengah', combinedCode: '4.20' },
  { zoneCode: '4', zoneName: 'Timur', code: '21', name: 'Sulawesi Utara', combinedCode: '4.21' },
  { zoneCode: '4', zoneName: 'Timur', code: '22', name: 'Taman Budaya Tionghoa', combinedCode: '4.22' },
  { zoneCode: '4', zoneName: 'Timur', code: '23', name: 'Taman Burung', combinedCode: '4.23' },
  { zoneCode: '4', zoneName: 'Timur', code: '24', name: 'Taman Piknik', combinedCode: '4.24' },
  { zoneCode: '4', zoneName: 'Timur', code: '25', name: 'Timor Timur', combinedCode: '4.25' },

  // ZONA 5 - UTARA (27)
  { zoneCode: '5', zoneName: 'Utara', code: '01', name: 'Aceh', combinedCode: '5.01' },
  { zoneCode: '5', zoneName: 'Utara', code: '02', name: 'Area Anjungan Terpadu', combinedCode: '5.02' },
  { zoneCode: '5', zoneName: 'Utara', code: '03', name: 'Bengkulu', combinedCode: '5.03' },
  { zoneCode: '5', zoneName: 'Utara', code: '04', name: 'Desa Seni', combinedCode: '5.04' },
  { zoneCode: '5', zoneName: 'Utara', code: '05', name: 'Food Court Pasar Nusantara', combinedCode: '5.05' },
  { zoneCode: '5', zoneName: 'Utara', code: '06', name: 'Gardu Induk PLN', combinedCode: '5.06' },
  { zoneCode: '5', zoneName: 'Utara', code: '07', name: 'Gedung Teknik', combinedCode: '5.07' },
  { zoneCode: '5', zoneName: 'Utara', code: '08', name: 'Gorontalo', combinedCode: '5.08' },
  { zoneCode: '5', zoneName: 'Utara', code: '09', name: 'Jambi', combinedCode: '5.09' },
  { zoneCode: '5', zoneName: 'Utara', code: '10', name: 'Kalimantan Barat', combinedCode: '5.10' },
  { zoneCode: '5', zoneName: 'Utara', code: '11', name: 'Kalimantan Selatan', combinedCode: '5.11' },
  { zoneCode: '5', zoneName: 'Utara', code: '12', name: 'Kalimantan Tengah', combinedCode: '5.12' },
  { zoneCode: '5', zoneName: 'Utara', code: '13', name: 'Kalimantan Timur', combinedCode: '5.13' },
  { zoneCode: '5', zoneName: 'Utara', code: '14', name: 'Kep. Riau', combinedCode: '5.14' },
  { zoneCode: '5', zoneName: 'Utara', code: '15', name: 'Maluku', combinedCode: '5.15' },
  { zoneCode: '5', zoneName: 'Utara', code: '16', name: 'Museum Monumen Penerangan', combinedCode: '5.16' },
  { zoneCode: '5', zoneName: 'Utara', code: '17', name: 'Museum Pemadam Kebakaran', combinedCode: '5.17' },
  { zoneCode: '5', zoneName: 'Utara', code: '18', name: 'Papua', combinedCode: '5.18' },
  { zoneCode: '5', zoneName: 'Utara', code: '19', name: 'Pintu 2', combinedCode: '5.19' },
  { zoneCode: '5', zoneName: 'Utara', code: '20', name: 'Poliklinik', combinedCode: '5.20' },
  { zoneCode: '5', zoneName: 'Utara', code: '21', name: 'Pos Polisi', combinedCode: '5.21' },
  { zoneCode: '5', zoneName: 'Utara', code: '22', name: 'Riau', combinedCode: '5.22' },
  { zoneCode: '5', zoneName: 'Utara', code: '23', name: 'Sky World', combinedCode: '5.23' },
  { zoneCode: '5', zoneName: 'Utara', code: '24', name: 'Sumatera Barat', combinedCode: '5.24' },
  { zoneCode: '5', zoneName: 'Utara', code: '25', name: 'Sumatera Selatan', combinedCode: '5.25' },
  { zoneCode: '5', zoneName: 'Utara', code: '26', name: 'Sumatera Utara', combinedCode: '5.26' },
  { zoneCode: '5', zoneName: 'Utara', code: '27', name: 'Taman Melati', combinedCode: '5.27' }
];

// ============================================================================
// 4. KODE 4 & KODE 5: KATEGORI & TIPE ASET
// ============================================================================
export interface AssetTypeRule {
  code: string; // 2 digit (01-15)
  name: string;
}

export interface AssetCategoryRule {
  code: string; // 3 char (TNH, BNG, INF, KND, PRM, ITT, FRI)
  name: string;
  types: AssetTypeRule[];
}

export const ASSET_CATEGORY_RULES: AssetCategoryRule[] = [
  {
    code: 'TNH',
    name: 'Tanah',
    types: [
      { code: '01', name: 'Lahan Operasional' },
      { code: '02', name: 'Lahan Komersial' },
      { code: '03', name: 'Lahan Parkir' }
    ]
  },
  {
    code: 'BNG',
    name: 'Bangunan',
    types: [
      { code: '01', name: 'Gedung Administrasi' },
      { code: '02', name: 'Gedung Operasional' },
      { code: '03', name: 'Gedung Utilitas' },
      { code: '04', name: 'Museum' },
      { code: '05', name: 'Tempat Ibadah' },
      { code: '06', name: 'Theater' },
      { code: '07', name: 'Gudang' },
      { code: '08', name: 'Pos Keamanan' }
    ]
  },
  {
    code: 'INF',
    name: 'Infrastruktur & Landskap',
    types: [
      { code: '01', name: 'Trotoar & Pedestrian' },
      { code: '02', name: 'Drainase & Saluran Air' },
      { code: '03', name: 'Jembatan' },
      { code: '04', name: 'Gerbang / Gate Kawasan' },
      { code: '05', name: 'Pagar' },
      { code: '06', name: 'Area Parkir (Fisik Aspal/Paving)' },
      { code: '07', name: 'Tiang Lampu & Penerangan' },
      { code: '08', name: 'Jaringan Utilitas Kawasan' },
      { code: '09', name: 'Sistem Air Bersih & Limbah' },
      { code: '10', name: 'Pohon Koleksi & Tanaman' },
      { code: '11', name: 'Hardscape (Jalan Taman/Plaza)' },
      { code: '12', name: 'Kolam & Air Mancur' },
      { code: '13', name: 'Patung & Ornamen Budaya' },
      { code: '14', name: 'Gazebo / Shelter Istirahat' },
      { code: '15', name: 'Papan Informasi' }
    ]
  },
  {
    code: 'KND',
    name: 'Kendaraan',
    types: [
      { code: '01', name: 'Kendaraan Operasional' },
      { code: '02', name: 'Kendaraan Pengunjung' },
      { code: '03', name: 'Shuttle Wisata' },
      { code: '04', name: 'Kendaraan Teknik' },
      { code: '05', name: 'Kendaraan Listrik' },
      { code: '06', name: 'Kendaraan Kebersihan' }
    ]
  },
  {
    code: 'PRM',
    name: 'Peralatan & Mesin',
    types: [
      { code: '01', name: 'Genset' },
      { code: '02', name: 'Pompa' },
      { code: '03', name: 'Lift & Eskalator' },
      { code: '04', name: 'Mesin Workshop' },
      { code: '05', name: 'Mesin Kebersihan' },
      { code: '06', name: 'AC' },
      { code: '07', name: 'Kompressor' },
      { code: '08', name: 'Peralatan Event / Tenda Sarnafil / Sound System' },
      { code: '09', name: 'Peralatan Utilitas Kantor' },
      { code: '10', name: 'Alat Teknik Lapangan' }
    ]
  },
  {
    code: 'ITT',
    name: 'IT & Telekomunikasi',
    types: [
      { code: '01', name: 'PC / Desktop' },
      { code: '02', name: 'Laptop' },
      { code: '03', name: 'Printer & Scanner' },
      { code: '04', name: 'CCTV & Security System' },
      { code: '05', name: 'Access Control' },
      { code: '06', name: 'Router & Switch Jaringan' },
      { code: '07', name: 'Videotron' },
      { code: '08', name: 'Sistem Ticketing' },
      { code: '09', name: 'Perangkat Audio Visual' },
      { code: '10', name: 'Handy Talkie (HT)' },
      { code: '11', name: 'Perangkat Dokumentasi (Kamera/Drone)' }
    ]
  },
  {
    code: 'FRI',
    name: 'Furniture & Interior',
    types: [
      { code: '01', name: 'Meja' },
      { code: '02', name: 'Kursi' },
      { code: '03', name: 'Lemari' },
      { code: '04', name: 'Sofa' },
      { code: '05', name: 'Rak Display' },
      { code: '06', name: 'Interior Museum' },
      { code: '07', name: 'Partisi' },
      { code: '08', name: 'Podium' },
      { code: '09', name: 'Interior Auditorium' }
    ]
  }
];

// ============================================================================
// HELPER FUNCTIONS FOR CODE RESOLUTION
// ============================================================================

/**
 * Mendapatkan Kode 1 (Kepemilikan) dari nama atau kode langsung
 */
export function resolveOwnershipCode(input: string): string {
  if (!input) return 'BMN';
  const clean = input.trim().toUpperCase();

  const foundByCode = ASSET_OWNERSHIP_RULES.find(r => r.code === clean);
  if (foundByCode) return foundByCode.code;

  const lower = input.toLowerCase();
  if (lower.includes('lva') || lower.includes('low value')) return 'LVA';
  if (lower.includes('bmn') || lower.includes('barang milik negara') || lower.includes('negara')) return 'BMN';
  if (lower.includes('twc') || lower.includes('taman wisata candi')) return 'TWC';
  if (lower.includes('bhv') || lower.includes('bhumi visatanda')) return 'BHV';
  if (lower.includes('kem') || lower.includes('kementerian') || lower.includes('kementrian')) return 'KEM';
  if (lower.includes('prv') || lower.includes('provinsi') || lower.includes('daerah')) return 'PRV';
  if (lower.includes('mtr') || lower.includes('mitra') || lower.includes('vendor')) return 'MTR';

  return 'BMN';
}

/**
 * Mendapatkan Kode 2 (Zona Kawasan 1-5) dari nama wilayah/zona atau kode langsung
 */
export function resolveZoneCode(regionOrZone?: string): { code: string; name: string; regionName: string } {
  if (!regionOrZone || !regionOrZone.trim()) {
    return { code: '2', name: 'Pusat', regionName: 'Wilayah Pusat' };
  }

  const clean = regionOrZone.trim();
  const byCode = ASSET_ZONE_RULES.find(z => z.code === clean);
  if (byCode) return { code: byCode.code, name: byCode.name, regionName: byCode.regionName };

  const lower = clean.toLowerCase();
  if (lower.includes('barat')) return { code: '1', name: 'Barat', regionName: 'Wilayah Barat' };
  if (lower.includes('pusat') || lower.includes('tengah')) return { code: '2', name: 'Pusat', regionName: 'Wilayah Pusat' };
  if (lower.includes('selatan')) return { code: '3', name: 'Selatan', regionName: 'Wilayah Selatan' };
  if (lower.includes('timur')) return { code: '4', name: 'Timur', regionName: 'Wilayah Timur' };
  if (lower.includes('utara')) return { code: '5', name: 'Utara', regionName: 'Wilayah Utara' };

  return { code: '2', name: 'Pusat', regionName: 'Wilayah Pusat' };
}

export interface ZoneAndLocationResolution {
  zoneCode: string; // Kode 2 (1 digit: 1..5)
  zoneName: string; // Barat, Pusat, Selatan, Timur, Utara
  locationCode: string; // Kode 3 (2 digit: 01..40+)
  locationName: string;
  combinedCode: string; // e.g. '1.03'
}

/**
 * Mendapatkan Kode 2 (Zona Kawasan) & Kode 3 (Lokasi Aset) berdasarkan nama lokasi, kode gabungan (misal '1.03'), atau wilayah
 */
export function resolveZoneAndLocationCode(
  locationNameOrCombined: string,
  areaOrRegion?: string,
  configuredLocations: ConfiguredLocation[] = []
): ZoneAndLocationResolution {
  const raw = (locationNameOrCombined || '').trim();

  // 1. Cek format kode gabungan langsung "X.YY" (misal "1.03", "2.01")
  const combinedMatch = raw.match(/^([1-5])\.(\d{2})$/);
  if (combinedMatch) {
    const [, zc, lc] = combinedMatch;
    const rule = ASSET_LOCATION_RULES.find(r => r.zoneCode === zc && r.code === lc);
    const zRule = ASSET_ZONE_RULES.find(z => z.code === zc)!;
    if (rule) {
      return {
        zoneCode: rule.zoneCode,
        zoneName: rule.zoneName,
        locationCode: rule.code,
        locationName: rule.name,
        combinedCode: rule.combinedCode
      };
    }
    return {
      zoneCode: zc,
      zoneName: zRule.name,
      locationCode: lc,
      locationName: `Lokasi ${zc}.${lc}`,
      combinedCode: `${zc}.${lc}`
    };
  }

  const lower = raw.toLowerCase();

  if (lower) {
    // 2a. Exact match di Kamus Master ASSET_LOCATION_RULES
    const exactMaster = ASSET_LOCATION_RULES.find(r => r.name.toLowerCase() === lower);
    if (exactMaster) {
      return {
        zoneCode: exactMaster.zoneCode,
        zoneName: exactMaster.zoneName,
        locationCode: exactMaster.code,
        locationName: exactMaster.name,
        combinedCode: exactMaster.combinedCode
      };
    }

    // 2b. Alias match di DEFAULT_ASSET_LOCATIONS lalu petakan ke ASSET_LOCATION_RULES
    const aliasDefault = DEFAULT_ASSET_LOCATIONS.find(
      d =>
        d.name.toLowerCase() === lower ||
        (d.aliases && d.aliases.some(a => a.toLowerCase() === lower))
    );
    if (aliasDefault) {
      const masterFromAlias = ASSET_LOCATION_RULES.find(
        r => r.name.toLowerCase() === aliasDefault.name.toLowerCase()
      );
      if (masterFromAlias) {
        return {
          zoneCode: masterFromAlias.zoneCode,
          zoneName: masterFromAlias.zoneName,
          locationCode: masterFromAlias.code,
          locationName: masterFromAlias.name,
          combinedCode: masterFromAlias.combinedCode
        };
      }
    }

    // 2c. Partial / fuzzy match di Kamus Master (prioritas panjang nama terpanjang agar "Pintu 1" tidak kalah oleh "Pintu")
    const sortedMaster = [...ASSET_LOCATION_RULES].sort((a, b) => b.name.length - a.name.length);
    const partialMaster = sortedMaster.find(
      r => lower.includes(r.name.toLowerCase()) || r.name.toLowerCase().includes(lower)
    );
    if (partialMaster) {
      return {
        zoneCode: partialMaster.zoneCode,
        zoneName: partialMaster.zoneName,
        locationCode: partialMaster.code,
        locationName: partialMaster.name,
        combinedCode: partialMaster.combinedCode
      };
    }

    // 2d. Cek lokasi kustom di configuredLocations
    const matchedConfig = configuredLocations.find(
      l => l.name.toLowerCase().trim() === lower
    );
    if (matchedConfig) {
      const zoneRes = resolveZoneCode(areaOrRegion || matchedConfig.region);
      const customInZone = configuredLocations
        .filter(l => resolveZoneCode(l.region).code === zoneRes.code)
        .filter(
          l =>
            !ASSET_LOCATION_RULES.some(
              r => r.name.toLowerCase() === l.name.toLowerCase().trim()
            )
        );
      const customIdx = customInZone.findIndex(
        l => l.name.toLowerCase().trim() === lower
      );
      const masterMaxInZone = ASSET_LOCATION_RULES.filter(r => r.zoneCode === zoneRes.code).length;
      const locNum = masterMaxInZone + (customIdx >= 0 ? customIdx + 1 : 1);
      const locCode = String(locNum).padStart(2, '0');
      return {
        zoneCode: zoneRes.code,
        zoneName: zoneRes.name,
        locationCode: locCode,
        locationName: matchedConfig.name,
        combinedCode: `${zoneRes.code}.${locCode}`
      };
    }
  }

  // 3. Fallback berdasarkan areaOrRegion jika diketahui, atau All Area TMII (2.01)
  if (areaOrRegion && areaOrRegion.trim()) {
    const zoneRes = resolveZoneCode(areaOrRegion);
    const firstInZone = ASSET_LOCATION_RULES.find(r => r.zoneCode === zoneRes.code);
    if (firstInZone) {
      return {
        zoneCode: zoneRes.code,
        zoneName: zoneRes.name,
        locationCode: '01',
        locationName: raw || firstInZone.name,
        combinedCode: `${zoneRes.code}.01`
      };
    }
  }

  return {
    zoneCode: '2',
    zoneName: 'Pusat',
    locationCode: '01',
    locationName: raw || 'All Area TMII',
    combinedCode: '2.01'
  };
}

/**
 * Mendapatkan Kode 4 (Kategori Aset)
 */
export function resolveCategoryCode(categoryName: string, customCategories: ConfiguredCategory[] = []): { code: string; label: string } {
  if (!categoryName) return { code: 'INF', label: 'Infrastruktur & Landskap' };
  const clean = categoryName.trim();

  const byCode = ASSET_CATEGORY_RULES.find(c => c.code.toUpperCase() === clean.toUpperCase());
  if (byCode) return { code: byCode.code, label: byCode.name };

  const lower = clean.toLowerCase();
  if (lower.includes('tanah')) return { code: 'TNH', label: 'Tanah' };
  if (lower.includes('bangunan') || lower.includes('gedung')) return { code: 'BNG', label: 'Bangunan' };
  if (lower.includes('infrastruktur') || lower.includes('landskap')) return { code: 'INF', label: 'Infrastruktur & Landskap' };
  if (lower.includes('kendaraan') || lower.includes('mobil') || lower.includes('motor') || lower.includes('shuttle')) return { code: 'KND', label: 'Kendaraan' };
  if (lower.includes('peralatan') || lower.includes('mesin') || lower.includes('mep') || lower.includes('mekanikal') || lower.includes('elektrikal')) return { code: 'PRM', label: 'Peralatan & Mesin' };
  if (lower.includes('it') || lower.includes('telekomunikasi') || lower.includes('komputer') || lower.includes('cctv')) return { code: 'ITT', label: 'IT & Telekomunikasi' };
  if (lower.includes('furniture') || lower.includes('interior') || lower.includes('mebel')) return { code: 'FRI', label: 'Furniture & Interior' };

  const customMatch = customCategories.find(c => c.category.toLowerCase() === lower);
  if (customMatch) {
    const genCode = customMatch.category.replace(/[^A-Za-z]/g, '').substring(0, 3).toUpperCase();
    return { code: genCode.padEnd(3, 'X'), label: customMatch.category };
  }

  return { code: 'INF', label: 'Infrastruktur & Landskap' };
}

/**
 * Mendapatkan Kode 5 (Tipe Aset) berdasarkan Kategori dan Nama Tipe
 */
export function resolveTypeCode(
  categoryName: string,
  typeName: string,
  customCategories: ConfiguredCategory[] = []
): { code: string; label: string } {
  const catRes = resolveCategoryCode(categoryName, customCategories);
  const catRule = ASSET_CATEGORY_RULES.find(c => c.code === catRes.code);

  if (!typeName) {
    const firstType = catRule?.types[0];
    return firstType ? { code: firstType.code, label: firstType.name } : { code: '01', label: 'Umum' };
  }

  const raw = typeName.trim();
  const lower = raw.toLowerCase();

  if (catRule) {
    const byDirectCode = catRule.types.find(t => t.code === raw);
    if (byDirectCode) return { code: byDirectCode.code, label: byDirectCode.name };

    const byName = catRule.types.find(
      t =>
        t.name.toLowerCase() === lower ||
        lower.includes(t.name.toLowerCase()) ||
        t.name.toLowerCase().includes(lower)
    );
    if (byName) return { code: byName.code, label: byName.name };
  }

  const customCat = customCategories.find(c => c.category.toLowerCase() === categoryName.toLowerCase());
  if (customCat && customCat.types.length > 0) {
    const idx = customCat.types.findIndex(t => t.toLowerCase() === lower);
    if (idx >= 0) {
      const numCode = String(idx + 1).padStart(2, '0');
      return { code: numCode, label: customCat.types[idx] };
    }
  }

  return { code: '01', label: typeName || 'Umum' };
}

/**
 * Mendapatkan Kode 6 (Tahun Beli / Perolehan) -> 2 digit tahun
 */
export function resolveYearCode(yearOrDate: string | number | undefined): { code: string; fullYear: string } {
  const now = new Date();
  let yearNum = now.getFullYear();

  if (typeof yearOrDate === 'number') {
    yearNum = yearOrDate;
  } else if (typeof yearOrDate === 'string' && yearOrDate.trim()) {
    const str = yearOrDate.trim();
    if (str.includes('-')) {
      const parts = str.split('-');
      const parsed = parseInt(parts[0], 10);
      if (!isNaN(parsed) && parsed > 1900 && parsed < 2100) yearNum = parsed;
    } else {
      const parsed = parseInt(str, 10);
      if (!isNaN(parsed) && parsed > 1900 && parsed < 2100) yearNum = parsed;
    }
  }

  const code = String(yearNum % 100).padStart(2, '0');
  return { code, fullYear: String(yearNum) };
}

// ============================================================================
// AUTO GENERATOR ENGINE (7 SEGMEN)
// ============================================================================

export interface AutoGenerateParams {
  ownership?: string; // Kode 1 (BMN, TWC, BHV, KEM, PRV, MTR, LVA)
  areaOrRegion?: string; // Kode 2 (Wilayah Barat..Utara / '1'..'5')
  locationNameOrCategory?: string; // Kode 3 (Nama lokasi atau gabungan '1.03')
  category?: string; // Kode 4 (Tanah, Bangunan, Infrastruktur, dll)
  type?: string; // Kode 5 (Nama tipe atau '01'..'15')
  acquisitionYearOrDate?: string | number; // Kode 6 (2026 -> '26')
}

export interface GeneratedAssetCodeResult {
  fullCode: string;
  prefix: string; // [Kode1][Kode2].[Kode3].[Kode4][Kode5].[Kode6]-
  kode1: { code: string; label: string };
  kode2: { code: string; label: string };
  kode3: { code: string; label: string };
  kode4: { code: string; label: string };
  kode5: { code: string; label: string };
  kode6: { code: string; fullYear: string };
  kode7: { sequenceNumber: number; sequenceStr: string };
  isExistingMatch: boolean;
  totalMatchingAssetsCount: number;
}

/**
 * Menghitung nomor urut selanjutnya dan men-generate kode aset resmi lengkap 7 segmen:
 * [Kode1][Kode2].[Kode3].[Kode4][Kode5].[Kode6]-[Kode7]
 * Contoh: BMN1.03.INF07.26-001
 */
export function generateNextAssetCode(
  params: AutoGenerateParams,
  existingAssets: { code: string }[] = [],
  configuredLocations: ConfiguredLocation[] = [],
  customCategories: ConfiguredCategory[] = []
): GeneratedAssetCodeResult {
  const k1Code = resolveOwnershipCode(params.ownership || 'BMN');
  const k1Rule = ASSET_OWNERSHIP_RULES.find(r => r.code === k1Code);
  const kode1 = { code: k1Code, label: k1Rule?.name || k1Code };

  const zoneLoc = resolveZoneAndLocationCode(
    params.locationNameOrCategory || '',
    params.areaOrRegion,
    configuredLocations
  );
  const kode2 = { code: zoneLoc.zoneCode, label: zoneLoc.zoneName };
  const kode3 = { code: zoneLoc.locationCode, label: zoneLoc.locationName };

  const kode4 = resolveCategoryCode(params.category || '', customCategories);
  const kode5 = resolveTypeCode(params.category || kode4.label, params.type || '', customCategories);
  const kode6 = resolveYearCode(params.acquisitionYearOrDate);

  // Prefix format standar 7 segmen: BMN1.03.INF07.26-
  const prefix = `${kode1.code}${kode2.code}.${kode3.code}.${kode4.code}${kode5.code}.${kode6.code}-`;
  const upperPrefix = prefix.toUpperCase();

  let maxSeq = 0;
  let matchCount = 0;

  existingAssets.forEach(a => {
    if (a && a.code) {
      const c = a.code.trim().toUpperCase();
      if (c.startsWith(upperPrefix)) {
        matchCount++;
        const suffix = c.substring(upperPrefix.length);
        const seqNum = parseInt(suffix, 10);
        if (!isNaN(seqNum) && seqNum > maxSeq) {
          maxSeq = seqNum;
        }
      }
    }
  });

  const nextSeq = maxSeq + 1;
  const sequenceStr = String(nextSeq).padStart(3, '0');
  const fullCode = `${prefix}${sequenceStr}`;

  return {
    fullCode,
    prefix,
    kode1,
    kode2,
    kode3,
    kode4,
    kode5,
    kode6,
    kode7: { sequenceNumber: nextSeq, sequenceStr },
    isExistingMatch: matchCount > 0,
    totalMatchingAssetsCount: matchCount
  };
}

// ============================================================================
// CODE PARSER (MENGURAI KODE ASET 7 SEGMEN)
// ============================================================================

export interface ParsedAssetCodeResult {
  isValid: boolean;
  isValidFormat: boolean;
  rawCode: string;
  kode1?: { code: string; label: string };
  kode2?: { code: string; label: string };
  kode3?: { code: string; label: string };
  kode4?: { code: string; label: string };
  kode5?: { code: string; label: string };
  kode6?: { code: string; fullYear: string };
  kode7?: { sequenceStr: string; sequenceNumber: number };
  // Alias kompatibilitas tampilan
  ownership?: { code: string; name: string };
  zone?: { code: string; name: string };
  locationArea?: { code: string; category: string };
  category?: { code: string; name: string };
  type?: { code: string; name: string };
  acquisitionYear?: string;
  sequenceNumber?: string;
  breakdownSummary?: string;
  explanation?: string;
  errorMessage?: string;
}

/**
 * Mem-parse kode aset standar 7 segmen (misal: BMN1.03.INF07.26-001)
 */
export function parseAssetCode(codeStr: string): ParsedAssetCodeResult {
  if (!codeStr || !codeStr.trim()) {
    return { isValid: false, isValidFormat: false, rawCode: codeStr, errorMessage: 'Kode aset tidak boleh kosong' };
  }

  const clean = codeStr.trim().toUpperCase();

  // Format regex standar 7 segmen: [Kode1:3][Kode2:1-5].[Kode3:2].[Kode4:3][Kode5:2].[Kode6:2]-[Kode7:3+]
  const regex = /^([A-Z]{3})([1-5])\.(\d{2})\.([A-Z]{3})(\d{2})\.(\d{2})-(\d{3,})$/;
  const match = clean.match(regex);

  if (!match) {
    return {
      isValid: false,
      isValidFormat: false,
      rawCode: codeStr,
      errorMessage: 'Format tidak sesuai aturan TMII 2026 [Kode1][Kode2].[Kode3].[Kode4][Kode5].[Kode6]-[Kode7] (Contoh: BMN1.03.INF07.26-001)'
    };
  }

  const [, k1, k2, k3, k4, k5, k6, k7] = match;

  // Kode 1: Kepemilikan
  const k1Rule = ASSET_OWNERSHIP_RULES.find(r => r.code === k1);
  const kode1 = { code: k1, label: k1Rule?.name || `Entitas ${k1}` };

  // Kode 2: Zona Kawasan
  const k2Rule = ASSET_ZONE_RULES.find(z => z.code === k2);
  const kode2 = { code: k2, label: k2Rule?.name || `Zona ${k2}` };

  // Kode 3: Lokasi Aset
  const k3Rule = ASSET_LOCATION_RULES.find(r => r.zoneCode === k2 && r.code === k3);
  const kode3 = { code: k3, label: k3Rule?.name || `Lokasi ${k2}.${k3}` };

  // Kode 4: Kategori Aset
  const k4Rule = ASSET_CATEGORY_RULES.find(c => c.code === k4);
  const kode4 = { code: k4, label: k4Rule?.name || `Kategori ${k4}` };

  // Kode 5: Tipe / Jenis Aset
  const k5Rule = k4Rule?.types.find(t => t.code === k5);
  const kode5 = { code: k5, label: k5Rule?.name || `Jenis Tipe ${k5}` };

  // Kode 6: Tahun Perolehan
  const year2000 = 2000 + parseInt(k6, 10);
  const kode6 = { code: k6, fullYear: String(year2000) };

  // Kode 7: Nomor Registrasi
  const seqNum = parseInt(k7, 10);
  const kode7 = { sequenceStr: k7, sequenceNumber: seqNum };

  const breakdownSummary = `${kode1.code} • Zona ${kode2.label} (${k2}.${k3}) • ${kode4.code}${kode5.code} • Thn ${kode6.fullYear} • #${k7}`;
  const explanation = `Aset ${kode1.label} (${k1}), Zona ${kode2.label} (${k2}) di ${kode3.label} (${k3}), Kategori ${kode4.label} (${k4}), Jenis ${kode5.label} (${k5}), tahun perolehan ${kode6.fullYear}, nomor urut ${seqNum}.`;

  return {
    isValid: true,
    isValidFormat: true,
    rawCode: clean,
    kode1,
    kode2,
    kode3,
    kode4,
    kode5,
    kode6,
    kode7,
    ownership: { code: k1, name: kode1.label },
    zone: { code: k2, name: kode2.label },
    locationArea: { code: `${k2}.${k3}`, category: `${kode2.label} — ${kode3.label}` },
    category: { code: k4, name: kode4.label },
    type: { code: k5, name: kode5.label },
    acquisitionYear: kode6.fullYear,
    sequenceNumber: k7,
    breakdownSummary,
    explanation
  };
}

// ============================================================================
// BATCH ASSET CODE GENERATOR (STANDARISASI MASSAL KODE ASET 7 SEGMEN)
// ============================================================================

export interface BatchAssetCodeItem {
  id: string;
  name: string;
  brand?: string;
  ownership?: string;
  area?: string;
  location: string;
  category?: string;
  type?: string;
  acquisitionDate?: string;
  currentCode: string;
  isCurrentCodeValid: boolean;
  generatedCode: string;
  hasChanged: boolean;
  prefix: string;
  sequenceNumber: number;
  breakdown: {
    k1: { code: string; label: string };
    k2: { code: string; label: string };
    k3: { code: string; label: string };
    k4: { code: string; label: string };
    k5: { code: string; label: string };
    k6: { code: string; fullYear: string };
    k7: { sequenceStr: string; sequenceNumber: number };
  };
}

export interface BatchGenerateOptions {
  mode: 'non_standard_only' | 'all_assets';
  configuredLocations?: ConfiguredLocation[];
  configuredCategories?: ConfiguredCategory[];
}

export interface BatchGenerateSummary {
  items: BatchAssetCodeItem[];
  totalAssets: number;
  validStandardCount: number;
  nonStandardCount: number;
  changedCount: number;
  prefixGroupsCount: number;
}

/**
 * Menghasilkan kode standar TMII 7 segmen untuk seluruh koleksi aset secara massal,
 * dengan penomoran urut sekuensial bebas tabrakan (collision-free).
 */
export function generateBatchAssetCodes(
  assets: {
    id: string;
    code: string;
    name: string;
    brand?: string;
    ownership?: string;
    area?: string;
    location: string;
    category?: string;
    type?: string;
    acquisitionDate?: string;
  }[],
  options: BatchGenerateOptions = { mode: 'non_standard_only' }
): BatchGenerateSummary {
  const { mode = 'non_standard_only', configuredLocations = [], configuredCategories = [] } = options;

  interface PreparedAsset {
    raw: (typeof assets)[0];
    parsedCurrent: ParsedAssetCodeResult;
    k1: { code: string; label: string };
    k2: { code: string; label: string };
    k3: { code: string; label: string };
    k4: { code: string; label: string };
    k5: { code: string; label: string };
    k6: { code: string; fullYear: string };
    prefix: string;
    sortKey: string;
  }

  const prepared: PreparedAsset[] = assets.map(asset => {
    const k1Code = resolveOwnershipCode(asset.ownership || 'BMN');
    const k1Rule = ASSET_OWNERSHIP_RULES.find(r => r.code === k1Code);
    const k1 = { code: k1Code, label: k1Rule?.name || k1Code };

    const zoneLoc = resolveZoneAndLocationCode(
      asset.location || '',
      asset.area,
      configuredLocations
    );
    const k2 = { code: zoneLoc.zoneCode, label: zoneLoc.zoneName };
    const k3 = { code: zoneLoc.locationCode, label: zoneLoc.locationName };

    const k4 = resolveCategoryCode(asset.category || '', configuredCategories);
    const k5 = resolveTypeCode(asset.category || k4.label, asset.type || '', configuredCategories);
    const k6 = resolveYearCode(asset.acquisitionDate);

    const prefix = `${k1.code}${k2.code}.${k3.code}.${k4.code}${k5.code}.${k6.code}-`;
    const parsedCurrent = parseAssetCode(asset.code || '');

    const sortKey = `${asset.acquisitionDate || '9999-99-99'}_${(asset.name || '').toLowerCase()}_${asset.id}`;

    return {
      raw: asset,
      parsedCurrent,
      k1,
      k2,
      k3,
      k4,
      k5,
      k6,
      prefix,
      sortKey
    };
  });

  const groupsByPrefix = new Map<string, PreparedAsset[]>();
  prepared.forEach(item => {
    const list = groupsByPrefix.get(item.prefix) || [];
    list.push(item);
    groupsByPrefix.set(item.prefix, list);
  });

  const resultMap = new Map<string, BatchAssetCodeItem>();

  groupsByPrefix.forEach((groupItems, prefix) => {
    if (mode === 'non_standard_only') {
      const usedSequences = new Set<number>();
      const needGeneration: PreparedAsset[] = [];

      groupItems.forEach(item => {
        const cleanCurrent = (item.raw.code || '').trim().toUpperCase();
        if (item.parsedCurrent.isValid && cleanCurrent.startsWith(prefix.toUpperCase())) {
          const seq = item.parsedCurrent.kode7?.sequenceNumber || 1;
          usedSequences.add(seq);

          const seqStr = String(seq).padStart(3, '0');
          resultMap.set(item.raw.id, {
            id: item.raw.id,
            name: item.raw.name,
            brand: item.raw.brand,
            ownership: item.raw.ownership,
            area: item.raw.area,
            location: item.raw.location,
            category: item.raw.category,
            type: item.raw.type,
            acquisitionDate: item.raw.acquisitionDate,
            currentCode: item.raw.code,
            isCurrentCodeValid: true,
            generatedCode: item.raw.code,
            hasChanged: false,
            prefix,
            sequenceNumber: seq,
            breakdown: {
              k1: item.k1,
              k2: item.k2,
              k3: item.k3,
              k4: item.k4,
              k5: item.k5,
              k6: item.k6,
              k7: { sequenceStr: seqStr, sequenceNumber: seq }
            }
          });
        } else {
          needGeneration.push(item);
        }
      });

      needGeneration.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

      let curSeq = 1;
      needGeneration.forEach(item => {
        while (usedSequences.has(curSeq)) {
          curSeq++;
        }
        usedSequences.add(curSeq);

        const seqStr = String(curSeq).padStart(3, '0');
        const genCode = `${prefix}${seqStr}`;

        resultMap.set(item.raw.id, {
          id: item.raw.id,
          name: item.raw.name,
          brand: item.raw.brand,
          ownership: item.raw.ownership,
          area: item.raw.area,
          location: item.raw.location,
          category: item.raw.category,
          type: item.raw.type,
          acquisitionDate: item.raw.acquisitionDate,
          currentCode: item.raw.code,
          isCurrentCodeValid: item.parsedCurrent.isValid,
          generatedCode: genCode,
          hasChanged: genCode !== (item.raw.code || '').trim(),
          prefix,
          sequenceNumber: curSeq,
          breakdown: {
            k1: item.k1,
            k2: item.k2,
            k3: item.k3,
            k4: item.k4,
            k5: item.k5,
            k6: item.k6,
            k7: { sequenceStr: seqStr, sequenceNumber: curSeq }
          }
        });
        curSeq++;
      });
    } else {
      groupItems.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

      groupItems.forEach((item, index) => {
        const seq = index + 1;
        const seqStr = String(seq).padStart(3, '0');
        const genCode = `${prefix}${seqStr}`;

        resultMap.set(item.raw.id, {
          id: item.raw.id,
          name: item.raw.name,
          brand: item.raw.brand,
          ownership: item.raw.ownership,
          area: item.raw.area,
          location: item.raw.location,
          category: item.raw.category,
          type: item.raw.type,
          acquisitionDate: item.raw.acquisitionDate,
          currentCode: item.raw.code,
          isCurrentCodeValid: item.parsedCurrent.isValid,
          generatedCode: genCode,
          hasChanged: genCode !== (item.raw.code || '').trim(),
          prefix,
          sequenceNumber: seq,
          breakdown: {
            k1: item.k1,
            k2: item.k2,
            k3: item.k3,
            k4: item.k4,
            k5: item.k5,
            k6: item.k6,
            k7: { sequenceStr: seqStr, sequenceNumber: seq }
          }
        });
      });
    }
  });

  const items: BatchAssetCodeItem[] = assets.map(a => resultMap.get(a.id)!);
  const totalAssets = items.length;
  const validStandardCount = items.filter(i => i.isCurrentCodeValid).length;
  const nonStandardCount = totalAssets - validStandardCount;
  const changedCount = items.filter(i => i.hasChanged).length;
  const prefixGroupsCount = groupsByPrefix.size;

  return {
    items,
    totalAssets,
    validStandardCount,
    nonStandardCount,
    changedCount,
    prefixGroupsCount
  };
}
