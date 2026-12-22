import {
  GovernanceDimension,
  MaturityConfig,
  MaturityInitiative,
  MaturityQuarter,
  MaturityScaleLevel,
  MaturityYearPhase
} from '../types';

export const MATURITY_STORAGE_KEY = 'tmii_maturity_config_v1';

export const QUARTER_OPTIONS: MaturityQuarter[] = ['Q1', 'Q2', 'Q3', 'Q4'];
export const PHASE_OPTIONS: MaturityYearPhase[] = ['2027', '2028', '2029', '2030'];

export const IAM_MATURITY_SCALE: MaturityScaleLevel[] = [
  {
    level: 0,
    label: 'Belum Sadar',
    range: '0,0 – 0,9',
    description: 'Aset dikelola tanpa sistem; tidak ada daftar aset; umur aset tidak diketahui.'
  },
  {
    level: 1,
    label: 'Sadar',
    range: '1,0 – 1,9',
    description: 'Kebutuhan disadari; praktik bergantung pada orang; daftar aset di Excel belum seragam.',
    targetYear: 'Akhir 2026'
  },
  {
    level: 2,
    label: 'Berkembang',
    range: '2,0 – 2,9',
    description: 'Proses & sistem dibangun namun belum merata (sistem TMII AM go-live, sebagian aset ter-tag QR).',
    targetYear: 'Target 2027'
  },
  {
    level: 3,
    label: 'Kompeten',
    range: '3,0 – 3,9',
    description: 'Proses berjalan konsisten & terdokumentasi (data induk akurat & ter-tag ≥95%, opname tahunan, SLA mutasi ≤5 hari).',
    targetYear: 'Target 2028'
  },
  {
    level: 4,
    label: 'Mengoptimalkan',
    range: '4,0 – 4,9',
    description: 'Data dipakai untuk memperbaiki keputusan (≥80% aset idle teroptimalisasi HBU/KSO/sewa, kajian LCC & EAC masuk RKAP).',
    targetYear: 'Target 2029'
  },
  {
    level: 5,
    label: 'Unggul',
    range: '5,0',
    description: 'Menjadi rujukan pihak lain (ISO 55001 dipertahankan; menjadi tempat belajar/benchmark unit lain).',
    targetYear: '2030+'
  }
];

export const DEFAULT_GOVERNANCE_DIMENSIONS: GovernanceDimension[] = [
  {
    id: 'dim-sop',
    dimension: 'SOP & Pembagian Peran',
    target2026: 'Belum baku, bergantung individu',
    target2027: '14 SOP disahkan, Custodian ditunjuk',
    target2028: 'Konsisten dijalankan seluruh unit',
    target2029: 'Di-review & disempurnakan berkala'
  },
  {
    id: 'dim-master',
    dimension: 'Data Induk & Tagging',
    target2026: 'Sebagian di Excel, belum seragam',
    target2027: 'Sistem TMII AM go-live, 100% aset baru ter-tag',
    target2028: '≥95% akurat & ter-tag; SLA mutasi ≤5 hari',
    target2029: '≥98% akurat, real-time'
  },
  {
    id: 'dim-opname',
    dimension: 'Stock Opname & Kontrol',
    target2026: 'Belum rutin, rawan ghost/zombie',
    target2027: 'Baseline opname, zombie asset diamankan Rp0/Rp1',
    target2028: 'Opname tahunan & uji SPI, 0 kanibalisasi informal',
    target2029: 'Kontrol terintegrasi & audit nihil temuan'
  },
  {
    id: 'dim-hbu',
    dimension: 'Aset Idle & HBU',
    target2026: 'Belum terdata lengkap',
    target2027: 'Terdaftar + dihitung biaya menahannya',
    target2028: 'Diputuskan bertahap, uji impairment rutin',
    target2029: '≥80% teroptimalisasi HBU/KSO/sewa'
  },
  {
    id: 'dim-disposal',
    dimension: 'Disposal & Hapus Buku',
    target2026: 'Belum terstandar',
    target2027: 'Paket dokumen PerBP 1/2026 mulai jalan',
    target2028: '100% patuh & selesai <12 bulan',
    target2029: 'Terintegrasi dengan LCC di RKAP'
  }
];

export const DEFAULT_MATURITY_INITIATIVES: MaturityInitiative[] = [
  // 2027 (L1 -> L2) — 12 items
  {
    id: 'init-01',
    phase: '2027',
    focus: 'Tata Kelola',
    title: 'Standarisasi kamus Data Induk, Status Aset, & Template BA baku',
    pic: 'Accounting & Asset',
    status: 'Selesai',
    progress: 100,
    startQuarter: 'Q1',
    endQuarter: 'Q1',
    weight: 10,
    notes: 'Kamus master kodefikasi TMII 2026 & template BAST terstandar.'
  },
  {
    id: 'init-02',
    phase: '2027',
    focus: 'Tata Kelola',
    title: 'Finalisasi Aset BMN (Barang Milik Negara)',
    pic: 'TWC & Asset',
    status: 'Berjalan',
    progress: 20,
    startQuarter: 'Q1',
    endQuarter: 'Q3',
    weight: 10
  },
  {
    id: 'init-03',
    phase: '2027',
    focus: 'Tata Kelola',
    title: 'Finalisasi & pengesahan 14 SOP Inti Asset Management',
    pic: 'Asset, Compliance',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q1',
    endQuarter: 'Q2',
    weight: 12
  },
  {
    id: 'init-04',
    phase: '2027',
    focus: 'Digitalisasi',
    title: 'Implementasi penuh sistem register tunggal (TMII AM go-live)',
    pic: 'Asset',
    status: 'Berjalan',
    progress: 50,
    startQuarter: 'Q1',
    endQuarter: 'Q2',
    weight: 12
  },
  {
    id: 'init-05',
    phase: '2027',
    focus: 'Digitalisasi',
    title: 'Wajib tagging QR (Zebra ZD230 / Silver Matte PET) 100% aset baru saat BAST',
    pic: 'Asset',
    status: 'Berjalan',
    progress: 10,
    startQuarter: 'Q2',
    endQuarter: 'Q4',
    weight: 8
  },
  {
    id: 'init-06',
    phase: '2027',
    focus: 'Digitalisasi',
    title: 'Penerapan jalur Capex Darurat (cegah pemecahan PO Opex)',
    pic: 'Procurement, Finance',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q2',
    endQuarter: 'Q3',
    weight: 6
  },
  {
    id: 'init-07',
    phase: '2027',
    focus: 'Baseline Opname',
    title: 'Stock Opname menyeluruh kawasan TMII',
    pic: 'Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q2',
    endQuarter: 'Q4',
    weight: 10
  },
  {
    id: 'init-08',
    phase: '2027',
    focus: 'Baseline Opname',
    title: 'Klasifikasi & pengamanan Zombie Asset (Rp0/Rp1) + tag',
    pic: 'Accounting & Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q3',
    endQuarter: 'Q4',
    weight: 6
  },
  {
    id: 'init-09',
    phase: '2027',
    focus: 'Baseline Opname',
    title: 'Pemetaan daftar aset idle (>6 bln) & biaya menahannya',
    pic: 'Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q3',
    endQuarter: 'Q4',
    weight: 6
  },
  {
    id: 'init-10',
    phase: '2027',
    focus: 'Legal & KSP',
    title: 'Pemetaan status Clean & Clear tanah/bangunan (sertifikat, okupasi, PBB)',
    pic: 'Asset Mgmt, Legal',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q2',
    endQuarter: 'Q4',
    weight: 8
  },
  {
    id: 'init-11',
    phase: '2027',
    focus: 'Legal & KSP',
    title: 'Penerapan stock opname bersama atas seluruh satwa di JSN',
    pic: 'Accounting & Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q3',
    endQuarter: 'Q4',
    weight: 6
  },
  {
    id: 'init-12',
    phase: '2027',
    focus: 'Disposal',
    title: 'Selesai pemetaan dan pengajuan disposal aset BMN',
    pic: 'Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q3',
    endQuarter: 'Q4',
    weight: 6
  },

  // 2028 (L2 -> L3) — 7 items
  {
    id: 'init-13',
    phase: '2028',
    focus: 'Kontrol Sistem',
    title: 'Audit kepatuhan tagging aset eksisting (target ≥90%)',
    pic: 'Asset, Internal Audit',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q1',
    endQuarter: 'Q2',
    weight: 16
  },
  {
    id: 'init-14',
    phase: '2028',
    focus: 'Kontrol Sistem',
    title: 'Penegakan SLA update mutasi & pinjam aset ≤5 hari kerja',
    pic: 'Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q1',
    endQuarter: 'Q4',
    weight: 12
  },
  {
    id: 'init-15',
    phase: '2028',
    focus: 'Pelaporan',
    title: 'Peluncuran dasbor pelaporan Asset Management bulanan ke Direksi',
    pic: 'Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q1',
    endQuarter: 'Q2',
    weight: 12
  },
  {
    id: 'init-16',
    phase: '2028',
    focus: 'Kanibalisasi',
    title: 'Penertiban prosedur kanibalisasi formal (on balance sheet)',
    pic: 'Asset & Facility',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q2',
    endQuarter: 'Q3',
    weight: 12
  },
  {
    id: 'init-17',
    phase: '2028',
    focus: 'Penilaian',
    title: 'Uji penurunan nilai (Impairment Test PSAK 236) aset idle & rusak berat',
    pic: 'Accounting & Asset',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q2',
    endQuarter: 'Q4',
    weight: 16
  },
  {
    id: 'init-18',
    phase: '2028',
    focus: 'Opname & Audit',
    title: 'Stock Opname tahunan terintegrasi (uji petik SPI) → target akurasi ≥95%',
    pic: 'Asset Mgmt, SPI',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q3',
    endQuarter: 'Q4',
    weight: 18
  },
  {
    id: 'init-19',
    phase: '2028',
    focus: 'Disposal',
    title: 'Eksekusi lelang/penjualan & hapus buku (<12 bulan sejak SK)',
    pic: 'Asset Mgmt, Panitia',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q1',
    endQuarter: 'Q4',
    weight: 14
  },

  // 2029 (L3 -> L4) — 3 items
  {
    id: 'init-20',
    phase: '2029',
    focus: 'Optimalisasi',
    title: 'Kajian Highest and Best Use (HBU) aset idle strategis >12 bulan',
    pic: 'Asset Mgmt, Komersial',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q1',
    endQuarter: 'Q2',
    weight: 35
  },
  {
    id: 'init-21',
    phase: '2029',
    focus: 'Optimalisasi',
    title: 'Eksekusi sewa/KSO/BOT dengan standar daftar periksa kontrak',
    pic: 'Legal, Komersial',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q2',
    endQuarter: 'Q4',
    weight: 35
  },
  {
    id: 'init-22',
    phase: '2029',
    focus: 'Integrasi RKAP',
    title: 'Wajib kajian LCC & EAC untuk seluruh usulan Capex besar di RKAP 2030',
    pic: 'Asset Mgmt, Finance',
    status: 'Belum Mulai',
    progress: 0,
    startQuarter: 'Q2',
    endQuarter: 'Q4',
    weight: 30
  }
];

export const DEFAULT_MATURITY_CONFIG: MaturityConfig = {
  initiatives: DEFAULT_MATURITY_INITIATIVES,
  dimensions: DEFAULT_GOVERNANCE_DIMENSIONS,
  weightMode: 'auto',
  phaseWeights: {
    '2027': 1,
    '2028': 1,
    '2029': 1,
    '2030': 1
  }
};

export interface CalculatedMaturityMetrics {
  totalInitiatives: number;
  doneCount: number;
  inProgressCount: number;
  notStartedCount: number;
  avgProgress: number; // 0-100
  maturityScore: number; // 0.0-5.0
  currentLevel: MaturityScaleLevel;
  nextLevel: MaturityScaleLevel | null;
  phaseProgress: Record<MaturityYearPhase, { count: number; done: number; running: number; pct: number }>;
  priorityRecommendations: MaturityInitiative[];
  insightHeadline: string;
  insightBody: string;
}

export function getLevelFromScore(score: number): MaturityScaleLevel {
  const clamped = Math.max(0, Math.min(5, score));
  if (clamped >= 5) return IAM_MATURITY_SCALE[5];
  const idx = Math.floor(clamped);
  return IAM_MATURITY_SCALE[idx] || IAM_MATURITY_SCALE[0];
}

export function calculateMaturityMetrics(config: MaturityConfig): CalculatedMaturityMetrics {
  const list = config.initiatives || [];
  const totalInitiatives = list.length;
  const doneCount = list.filter(i => i.status === 'Selesai').length;
  const inProgressCount = list.filter(i => i.status === 'Berjalan').length;
  const notStartedCount = list.filter(i => i.status === 'Belum Mulai').length;

  const avgProgress = totalInitiatives
    ? Number((list.reduce((sum, i) => sum + Math.max(0, Math.min(100, i.progress || 0)), 0) / totalInitiatives).toFixed(2))
    : 0;

  const phaseKeys: MaturityYearPhase[] = ['2027', '2028', '2029', '2030'];
  const phaseProgress = {} as Record<MaturityYearPhase, { count: number; done: number; running: number; pct: number }>;

  phaseKeys.forEach(yr => {
    const items = list.filter(i => i.phase === yr);
    if (items.length === 0) {
      phaseProgress[yr] = { count: 0, done: 0, running: 0, pct: 0 };
      return;
    }

    let pct = 0;
    if (config.weightMode === 'custom') {
      const totalW = items.reduce((s, it) => s + Math.max(0, it.weight || 0), 0);
      if (totalW > 0) {
        pct = items.reduce((s, it) => s + (Math.max(0, Math.min(100, it.progress || 0)) * Math.max(0, it.weight || 0)), 0) / totalW;
      } else {
        pct = items.reduce((s, it) => s + Math.max(0, Math.min(100, it.progress || 0)), 0) / items.length;
      }
    } else {
      pct = items.reduce((s, it) => s + Math.max(0, Math.min(100, it.progress || 0)), 0) / items.length;
    }

    phaseProgress[yr] = {
      count: items.length,
      done: items.filter(i => i.status === 'Selesai').length,
      running: items.filter(i => i.status === 'Berjalan').length,
      pct: Number(pct.toFixed(1))
    };
  });

  // Base baseline = 1.0 (Akhir 2026 Level 1 – Sadar)
  // Each phase (2027 L1->L2, 2028 L2->L3, 2029 L3->L4, 2030 L4->L5) adds up to its weight factor (default 1.0 each)
  const w27 = config.weightMode === 'custom' ? Math.max(0, config.phaseWeights['2027'] ?? 1) : 1;
  const w28 = config.weightMode === 'custom' ? Math.max(0, config.phaseWeights['2028'] ?? 1) : 1;
  const w29 = config.weightMode === 'custom' ? Math.max(0, config.phaseWeights['2029'] ?? 1) : 1;
  const w30 = config.weightMode === 'custom' ? Math.max(0, config.phaseWeights['2030'] ?? 1) : 1;

  const rawIncrement =
    (phaseProgress['2027'].pct / 100) * w27 +
    (phaseProgress['2028'].pct / 100) * w28 +
    (phaseProgress['2029'].pct / 100) * w29 +
    (phaseProgress['2030'].pct / 100) * w30;

  // Normalize custom total if user scales phase weights
  const totalPhaseWeight = w27 + w28 + w29 + w30;
  const normalizedIncrement =
    config.weightMode === 'custom' && totalPhaseWeight > 0 && Math.abs(totalPhaseWeight - 4) > 0.01
      ? (rawIncrement / totalPhaseWeight) * 4
      : rawIncrement;

  const maturityScore = totalInitiatives === 0
    ? 0
    : Number(Math.max(0, Math.min(5, 1.0 + normalizedIncrement)).toFixed(2));

  const currentLevel = getLevelFromScore(maturityScore);
  const nextLevel = currentLevel.level < 5 ? IAM_MATURITY_SCALE[currentLevel.level + 1] : null;

  // Pick top 3 priority recommendations ("Satu Langkah Naik Kelas"):
  // Focus on current active target phase first, incomplete items, sorted by highest weight then lowest progress
  const activeTargetPhase: MaturityYearPhase =
    currentLevel.level <= 1 ? '2027' :
    currentLevel.level === 2 ? '2028' :
    currentLevel.level === 3 ? '2029' : '2030';

  const incomplete = list.filter(i => i.status !== 'Selesai' && i.progress < 100);
  const priorityRecommendations = [...incomplete]
    .sort((a, b) => {
      const aInPhase = a.phase === activeTargetPhase ? 1 : 0;
      const bInPhase = b.phase === activeTargetPhase ? 1 : 0;
      if (aInPhase !== bInPhase) return bInPhase - aInPhase;
      const weightDiff = (b.weight || 0) - (a.weight || 0);
      if (weightDiff !== 0) return weightDiff;
      return (a.progress || 0) - (b.progress || 0);
    })
    .slice(0, 3);

  const gapToNext = nextLevel ? Math.max(0, Number((nextLevel.level - maturityScore).toFixed(2))) : 0;

  const insightHeadline = nextLevel
    ? `TMII berada di Tingkat ${currentLevel.level} (${currentLevel.label}) — butuh +${gapToNext.toFixed(2)} poin menuju Tingkat ${nextLevel.level} (${nextLevel.label}).`
    : `TMII telah mencapai Tingkat 5 (Unggul) sebagai rujukan manajemen aset.`;

  const insightBody = nextLevel
    ? `Saat ini ${doneCount} dari ${totalInitiatives} inisiatif telah selesai dan ${inProgressCount} sedang berjalan (rata-rata ${avgProgress.toLocaleString('id-ID')}%). Fokuskan percepatan pada 3 inisiatif prioritas di bawah untuk segera naik kelas ke ${nextLevel.label} (${nextLevel.targetYear || 'berikutnya'}).`
    : `Seluruh inisiatif strategis telah tercapai. Pertahankan standar ISO 55001 dan jadilah benchmark bagi unit lain.`;

  return {
    totalInitiatives,
    doneCount,
    inProgressCount,
    notStartedCount,
    avgProgress,
    maturityScore,
    currentLevel,
    nextLevel,
    phaseProgress,
    priorityRecommendations,
    insightHeadline,
    insightBody
  };
}

export function loadLocalMaturityConfig(): MaturityConfig {
  if (typeof window === 'undefined') return DEFAULT_MATURITY_CONFIG;
  try {
    const raw = window.localStorage.getItem(MATURITY_STORAGE_KEY);
    if (!raw) return DEFAULT_MATURITY_CONFIG;
    const parsed = JSON.parse(raw) as Partial<MaturityConfig>;
    if (!Array.isArray(parsed.initiatives) || !Array.isArray(parsed.dimensions)) {
      return DEFAULT_MATURITY_CONFIG;
    }
    return {
      initiatives: parsed.initiatives,
      dimensions: parsed.dimensions,
      weightMode: parsed.weightMode === 'custom' ? 'custom' : 'auto',
      phaseWeights: {
        '2027': typeof parsed.phaseWeights?.['2027'] === 'number' ? parsed.phaseWeights['2027'] : 1,
        '2028': typeof parsed.phaseWeights?.['2028'] === 'number' ? parsed.phaseWeights['2028'] : 1,
        '2029': typeof parsed.phaseWeights?.['2029'] === 'number' ? parsed.phaseWeights['2029'] : 1,
        '2030': typeof parsed.phaseWeights?.['2030'] === 'number' ? parsed.phaseWeights['2030'] : 1
      },
      updatedAt: parsed.updatedAt,
      updatedBy: parsed.updatedBy
    };
  } catch {
    return DEFAULT_MATURITY_CONFIG;
  }
}

export function saveLocalMaturityConfig(config: MaturityConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MATURITY_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}
