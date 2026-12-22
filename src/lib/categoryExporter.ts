import * as XLSX from 'xlsx';
import { ConfiguredCategory, FixedAsset } from '../types';
import { resolveCategoryCode, resolveTypeCode } from './assetCodeGenerator';

export interface CategoryTypeExportRow {
  'No': number;
  'Kode Kategori (K4)': string;
  'Nama Kategori Aset': string;
  'Kode Jenis (K5)': string;
  'Nama Jenis / Tipe Aset': string;
  'Kode Gabungan (K4K5)': string;
  'Jumlah Aset Terdaftar': number;
  'Total Nilai Perolehan (IDR)': number;
  'Nilai Perolehan (Terformat)': string;
  'Sumber Konfigurasi': string;
  'ID Dokumen': string;
}

export interface CategorySummaryExportRow {
  'No': number;
  'Kode Kategori (K4)': string;
  'Nama Kategori Aset': string;
  'Jumlah Jenis Turunan': number;
  'Daftar Jenis Aset': string;
  'Jumlah Aset Terdaftar': number;
  'Total Nilai Perolehan (IDR)': number;
  'Nilai Perolehan (Terformat)': string;
  'Sumber Konfigurasi': string;
  'ID Dokumen': string;
}

function formatRupiah(val: number): string {
  if (!val || isNaN(val)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(val);
}

/**
 * Memetakan daftar kategori & jenis aset ke baris detail dan ringkasan
 */
export function prepareCategoriesExportData(
  categories: ConfiguredCategory[],
  assets: FixedAsset[] = []
): {
  detailRows: CategoryTypeExportRow[];
  summaryRows: CategorySummaryExportRow[];
} {
  if (!categories || categories.length === 0) {
    return { detailRows: [], summaryRows: [] };
  }

  // Agregasi jumlah & nilai aset per (kategori, jenis) dan per kategori
  const catCountMap: Record<string, number> = {};
  const catValueMap: Record<string, number> = {};
  const typeCountMap: Record<string, number> = {};
  const typeValueMap: Record<string, number> = {};

  assets.forEach(ast => {
    if (!ast) return;
    const catKey = (ast.category || '').trim().toLowerCase();
    const typeKey = (ast.type || '').trim().toLowerCase();
    const cost = Number(ast.acquisitionCost) || 0;

    if (catKey) {
      catCountMap[catKey] = (catCountMap[catKey] || 0) + 1;
      catValueMap[catKey] = (catValueMap[catKey] || 0) + cost;

      if (typeKey) {
        const pairKey = `${catKey}::${typeKey}`;
        typeCountMap[pairKey] = (typeCountMap[pairKey] || 0) + 1;
        typeValueMap[pairKey] = (typeValueMap[pairKey] || 0) + cost;
      }
    }
  });

  const detailRows: CategoryTypeExportRow[] = [];
  const summaryRows: CategorySummaryExportRow[] = [];

  let detailIndex = 1;

  categories.forEach((cat, catIdx) => {
    const cleanCat = (cat.category || '').trim();
    const catLower = cleanCat.toLowerCase();
    const catCodeObj = resolveCategoryCode(cleanCat, categories);
    const isCustom = cat.id && !cat.id.startsWith('default-');
    const sourceLabel = isCustom ? 'Kustom Database Firestore' : 'Master Database TMII';
    const docId = cat.id || `cat-${catIdx + 1}`;
    const types = Array.isArray(cat.types) ? cat.types : [];

    const catAssetCount = catCountMap[catLower] || 0;
    const catAssetValue = catValueMap[catLower] || 0;

    summaryRows.push({
      'No': catIdx + 1,
      'Kode Kategori (K4)': catCodeObj.code,
      'Nama Kategori Aset': cleanCat,
      'Jumlah Jenis Turunan': types.length,
      'Daftar Jenis Aset': types.length > 0 ? types.join(', ') : '-',
      'Jumlah Aset Terdaftar': catAssetCount,
      'Total Nilai Perolehan (IDR)': catAssetValue,
      'Nilai Perolehan (Terformat)': formatRupiah(catAssetValue),
      'Sumber Konfigurasi': sourceLabel,
      'ID Dokumen': docId
    });

    if (types.length === 0) {
      detailRows.push({
        'No': detailIndex++,
        'Kode Kategori (K4)': catCodeObj.code,
        'Nama Kategori Aset': cleanCat,
        'Kode Jenis (K5)': '-',
        'Nama Jenis / Tipe Aset': '(Belum ada jenis turunan)',
        'Kode Gabungan (K4K5)': catCodeObj.code,
        'Jumlah Aset Terdaftar': catAssetCount,
        'Total Nilai Perolehan (IDR)': catAssetValue,
        'Nilai Perolehan (Terformat)': formatRupiah(catAssetValue),
        'Sumber Konfigurasi': sourceLabel,
        'ID Dokumen': docId
      });
    } else {
      types.forEach(typeName => {
        const cleanType = (typeName || '').trim();
        const typeLower = cleanType.toLowerCase();
        const typeCodeObj = resolveTypeCode(cleanCat, cleanType, categories);
        const pairKey = `${catLower}::${typeLower}`;
        const tCount = typeCountMap[pairKey] || 0;
        const tValue = typeValueMap[pairKey] || 0;

        detailRows.push({
          'No': detailIndex++,
          'Kode Kategori (K4)': catCodeObj.code,
          'Nama Kategori Aset': cleanCat,
          'Kode Jenis (K5)': typeCodeObj.code,
          'Nama Jenis / Tipe Aset': cleanType,
          'Kode Gabungan (K4K5)': `${catCodeObj.code}${typeCodeObj.code}`,
          'Jumlah Aset Terdaftar': tCount,
          'Total Nilai Perolehan (IDR)': tValue,
          'Nilai Perolehan (Terformat)': formatRupiah(tValue),
          'Sumber Konfigurasi': sourceLabel,
          'ID Dokumen': docId
        });
      });
    }
  });

  return { detailRows, summaryRows };
}

function autoFitColumns<T extends Record<string, any>>(rows: T[]): XLSX.ColInfo[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map(key => {
    let maxLen = key.length;
    for (const row of rows) {
      const val = row[key];
      if (val !== undefined && val !== null) {
        maxLen = Math.max(maxLen, String(val).length);
      }
    }
    return { wch: Math.min(Math.max(maxLen + 3, 10), 60) };
  });
}

/**
 * Ekspor daftar kategori dan jenis aset ke file Excel (.xlsx) atau CSV (.csv)
 */
export function exportConfiguredCategories(
  categories: ConfiguredCategory[],
  options: {
    format?: 'xlsx' | 'csv';
    fileName?: string;
    assets?: FixedAsset[];
  } = {}
) {
  const {
    format = 'xlsx',
    fileName = `Daftar_Kategori_dan_Jenis_Aset_TMII_${new Date().toISOString().split('T')[0]}`,
    assets = []
  } = options;

  const { detailRows, summaryRows } = prepareCategoriesExportData(categories, assets);
  if (detailRows.length === 0) {
    throw new Error('Tidak ada data kategori dan jenis aset untuk diunduh.');
  }

  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  wsDetail['!cols'] = autoFitColumns(detailRows);

  if (format === 'csv') {
    const csvContent = XLSX.utils.sheet_to_csv(wsDetail);
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${fileName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Kategori & Jenis Aset');

  if (summaryRows.length > 0) {
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    wsSummary['!cols'] = autoFitColumns(summaryRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Kategori');
  }

  XLSX.writeFile(wb, `${fileName}.xlsx`);
}
