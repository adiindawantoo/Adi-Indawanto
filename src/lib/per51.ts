import { FixedAsset } from '../types';
import { parseAssetCode } from './assetCodeGenerator';
import { calculateAssetDepreciationForMonth } from './depreciation';

export type Per51PortfolioCode = 'A' | 'B' | 'C' | 'D';

export type Per51AssetClass =
  | 'Tanah'
  | 'Bangunan Lapangan'
  | 'Bangunan Prasarana'
  | 'Bangunan Gedung'
  | 'Kendaraan Bermotor'
  | 'Mesin & Peralatan'
  | 'Perabotan & Perlengkapan'
  | 'Instalasi & Jaringan';

export type Per51OwnershipGroup =
  | 'BHIVA (Korporasi)'
  | 'BMN / KSP Kemensetneg'
  | 'Pihak Ketiga / Tenant';

export type Per51TaggingFilter =
  | 'Sudah Ter-tag'
  | 'Belum Ter-tag'
  | 'Zombie Asset (Rp0/Rp1)';

export type Per51DisposalStage =
  | 'Usulan'
  | 'Review / KJPP'
  | 'Proses Dekom / RUPS'
  | 'Sudah Hapus Buku (Arsip)';

export interface Per51PortfolioMeta {
  code: Per51PortfolioCode;
  shortLabel: string;
  label: string;
  filterLabel: string;
  description: string;
  color: string;
  badgeClass: string;
  barClass: string;
}

export const PER51_PORTFOLIO_STATUSES: Per51PortfolioMeta[] = [
  {
    code: 'A',
    shortLabel: 'Status A',
    label: 'Status A - Aset Tetap Dikerjasamakan',
    filterLabel: 'Status A - Dikerjasamakan',
    description: 'Aset dikerjasamakan melalui KSO, sewa, atau pengelolaan mitra.',
    color: '#2563EB',
    badgeClass: 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
    barClass: 'bg-blue-600'
  },
  {
    code: 'B',
    shortLabel: 'Status B',
    label: 'Status B - Aset Tetap Potensial',
    filterLabel: 'Status B - Potensial',
    description: 'Aset potensial yang disiapkan untuk optimalisasi / komersialisasi.',
    color: '#7C3AED',
    badgeClass: 'bg-violet-50 text-violet-700 border border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    barClass: 'bg-violet-600'
  },
  {
    code: 'C',
    shortLabel: 'Status C',
    label: 'Status C - Aset Tetap Operasional',
    filterLabel: 'Status C - Operasional',
    description: 'Aset aktif digunakan untuk mendukung kegiatan operasional TMII.',
    color: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    barClass: 'bg-emerald-600'
  },
  {
    code: 'D',
    shortLabel: 'Status D',
    label: 'Status D - Aset Tetap Evaluasi (Idle)',
    filterLabel: 'Status D - Evaluasi (Idle)',
    description: 'Aset menganggur / rusak berat yang memerlukan evaluasi tindak lanjut.',
    color: '#D97706',
    badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    barClass: 'bg-amber-500'
  }
];

export const PER51_PORTFOLIO_MAP: Record<Per51PortfolioCode, Per51PortfolioMeta> = {
  A: PER51_PORTFOLIO_STATUSES[0],
  B: PER51_PORTFOLIO_STATUSES[1],
  C: PER51_PORTFOLIO_STATUSES[2],
  D: PER51_PORTFOLIO_STATUSES[3]
};

export const PER51_ASSET_CLASSES: Per51AssetClass[] = [
  'Tanah',
  'Bangunan Lapangan',
  'Bangunan Prasarana',
  'Bangunan Gedung',
  'Kendaraan Bermotor',
  'Mesin & Peralatan',
  'Perabotan & Perlengkapan',
  'Instalasi & Jaringan'
];

export const PER51_OWNERSHIP_GROUPS: Per51OwnershipGroup[] = [
  'BHIVA (Korporasi)',
  'BMN / KSP Kemensetneg',
  'Pihak Ketiga / Tenant'
];

export const PER51_TAGGING_OPTIONS: Per51TaggingFilter[] = [
  'Sudah Ter-tag',
  'Belum Ter-tag',
  'Zombie Asset (Rp0/Rp1)'
];

export const PER51_DISPOSAL_STAGES: Per51DisposalStage[] = [
  'Usulan',
  'Review / KJPP',
  'Proses Dekom / RUPS',
  'Sudah Hapus Buku (Arsip)'
];

export function getPortfolioMeta(code: Per51PortfolioCode): Per51PortfolioMeta {
  return PER51_PORTFOLIO_MAP[code] || PER51_PORTFOLIO_MAP.C;
}

/**
 * Determine PER-51 Portfolio Status (A/B/C/D).
 * Uses explicit field if stored; otherwise deterministically infers from real asset metadata.
 */
export function getAssetPortfolioStatus(asset: FixedAsset): Per51PortfolioCode {
  if (
    asset.portfolioStatus === 'A' ||
    asset.portfolioStatus === 'B' ||
    asset.portfolioStatus === 'C' ||
    asset.portfolioStatus === 'D'
  ) {
    return asset.portfolioStatus;
  }

  if (
    asset.status === 'Non-Aktif' ||
    asset.status === 'Dihapuskan' ||
    asset.condition === 'Rusak Berat' ||
    asset.condition === 'Demolished'
  ) {
    return 'D';
  }

  const own = (asset.ownership || '').toLowerCase();
  if (
    own.includes('mitra') ||
    own.includes('vendor') ||
    own.includes('tenant') ||
    own.includes('kso') ||
    own.includes('kerjasama')
  ) {
    return 'A';
  }

  return 'C';
}

/**
 * Determine standardized PER-51 Pasal 5 Asset Class.
 * Uses explicit field if stored; otherwise deterministically maps from existing category/type/name.
 */
export function getAssetClassPer51(asset: FixedAsset): Per51AssetClass {
  if (asset.assetClassPer51 && PER51_ASSET_CLASSES.includes(asset.assetClassPer51)) {
    return asset.assetClassPer51;
  }

  const haystack = `${asset.category || ''} ${asset.type || ''} ${asset.name || ''}`.toLowerCase();

  if (haystack.includes('tanah') || haystack.includes('lahan')) {
    return 'Tanah';
  }
  if (
    haystack.includes('kendaraan') ||
    haystack.includes('shuttle') ||
    haystack.includes('mobil') ||
    haystack.includes('motor') ||
    haystack.includes('bus ') ||
    haystack.includes('truk')
  ) {
    return 'Kendaraan Bermotor';
  }
  if (
    haystack.includes('furniture') ||
    haystack.includes('furnitur') ||
    haystack.includes('interior') ||
    haystack.includes('meja') ||
    haystack.includes('kursi') ||
    haystack.includes('lemari') ||
    haystack.includes('sofa') ||
    haystack.includes('partisi') ||
    haystack.includes('podium') ||
    haystack.includes('rak ')
  ) {
    return 'Perabotan & Perlengkapan';
  }
  if (
    haystack.includes('it & telekomunikasi') ||
    haystack.includes('jaringan') ||
    haystack.includes('router') ||
    haystack.includes('switch') ||
    haystack.includes('cctv') ||
    haystack.includes('videotron') ||
    haystack.includes('access control') ||
    haystack.includes('instalasi') ||
    haystack.includes('drainase') ||
    haystack.includes('listrik') ||
    haystack.includes('saluran air') ||
    haystack.includes('kabel') ||
    haystack.includes('tiang lampu')
  ) {
    return 'Instalasi & Jaringan';
  }
  if (
    haystack.includes('bangunan') ||
    haystack.includes('gedung') ||
    haystack.includes('museum') ||
    haystack.includes('theater') ||
    haystack.includes('gudang') ||
    haystack.includes('pos keamanan') ||
    haystack.includes('ibadah')
  ) {
    return 'Bangunan Gedung';
  }
  if (
    haystack.includes('lapangan') ||
    haystack.includes('area parkir') ||
    haystack.includes('trotoar') ||
    haystack.includes('hardscape') ||
    haystack.includes('plaza')
  ) {
    return 'Bangunan Lapangan';
  }
  if (
    haystack.includes('infrastruktur') ||
    haystack.includes('jembatan') ||
    haystack.includes('gerbang') ||
    haystack.includes('pagar') ||
    haystack.includes('kolam') ||
    haystack.includes('gazebo') ||
    haystack.includes('patung') ||
    haystack.includes('papan informasi')
  ) {
    return 'Bangunan Prasarana';
  }
  return 'Mesin & Peralatan';
}

/**
 * Group ownership entity into 3 PER-51 executive slicer buckets.
 */
export function getOwnershipGroup(asset: FixedAsset): Per51OwnershipGroup {
  const own = (asset.ownership || '').toLowerCase();
  if (
    own.includes('bmn') ||
    own.includes('negara') ||
    own.includes('setneg') ||
    own.includes('kemensetneg') ||
    own.includes('kementrian') ||
    own.includes('kementerian') ||
    own.includes('provinsi')
  ) {
    return 'BMN / KSP Kemensetneg';
  }
  if (
    own.includes('mtr') ||
    own.includes('mitra') ||
    own.includes('vendor') ||
    own.includes('tenant') ||
    own.includes('pihak ketiga')
  ) {
    return 'Pihak Ketiga / Tenant';
  }
  return 'BHIVA (Korporasi)';
}

/**
 * Zombie Asset check: acquisition cost Rp0 or Rp1.
 */
export function isZombieAsset(asset: FixedAsset): boolean {
  const cost = Number(asset.acquisitionCost) || 0;
  return cost <= 1;
}

/**
 * QR Tagging status check: explicit flag if present, else standard 7-segment TMII code check.
 */
export function isAssetTagged(asset: FixedAsset): boolean {
  if (typeof asset.isTagged === 'boolean') return asset.isTagged;
  if (!asset.code || !asset.code.trim()) return false;
  return parseAssetCode(asset.code).isValidFormat;
}

/**
 * Disposal pipeline stage for non-active / demolished / written-off assets.
 */
export function getAssetDisposalStage(asset: FixedAsset): Per51DisposalStage | null {
  if (asset.disposalStage && PER51_DISPOSAL_STAGES.includes(asset.disposalStage)) {
    return asset.disposalStage;
  }
  if (asset.status === 'Dihapuskan') {
    return 'Sudah Hapus Buku (Arsip)';
  }
  if (asset.condition === 'Demolished' || asset.status === 'Non-Aktif') {
    return 'Usulan';
  }
  return null;
}

/**
 * Returns true if Status D (Evaluasi / Idle) asset has been awaiting decision > 12 months.
 */
export function isIdleOver12Months(asset: FixedAsset, now: Date = new Date()): boolean {
  if (getAssetPortfolioStatus(asset) !== 'D') return false;
  const dateStr = asset.idleSince || asset.lastMaintenance || asset.acquisitionDate || asset.createdAt;
  if (!dateStr) return false;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return false;
  const diffDays = (now.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays > 365;
}

export function getAssetBookValue(asset: FixedAsset, targetYearMonth?: string): number {
  const ym = targetYearMonth || new Date().toISOString().slice(0, 7);
  try {
    return Math.max(0, calculateAssetDepreciationForMonth(asset, ym).bookValue);
  } catch {
    return Number(asset.acquisitionCost) || 0;
  }
}

export function getAssetAcquisitionYear(asset: FixedAsset): string {
  const str = asset.acquisitionDate || '';
  const match = str.match(/(19\d{2}|20\d{2})/);
  return match ? match[1] : '-';
}

export function formatCompactRupiah(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} Jt`;
  }
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}
