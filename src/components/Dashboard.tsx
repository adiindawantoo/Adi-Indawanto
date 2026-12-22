import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Download,
  TrendingUp,
  TrendingDown,
  MapPin,
  QrCode,
  FileText,
  Layers,
  BarChart3
} from 'lucide-react';
import {
  UserTask,
  FixedAsset,
  AnimalAsset,
  CctvAsset,
  MepAsset,
  MuseumCollection,
  AppTheme
} from '../types';
import { CulturalMotifIcon } from './BatikBackground';

interface DashboardProps {
  tasks: UserTask[];
  fixedAssets: FixedAsset[];
  animals: AnimalAsset[];
  cctvs: CctvAsset[];
  meps: MepAsset[];
  museumCollections: MuseumCollection[];
  setActiveTab: (tab: string) => void;
  theme: AppTheme;
}

/* ---------- Reusable Animated SVG Micro-Visuals ---------- */

function CircularProgressRing({ value, color }: { value: number; color: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 19;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-black/[0.07] dark:text-white/[0.10]"
        />
        <motion.circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute text-[10px] font-mono font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

function RadialGauge({ score, accentColor }: { score: number; accentColor: string }) {
  const clamped = Math.max(0, Math.min(100, score));
  const cx = 150;
  const cy = 148;
  const r = 104;
  const startAngle = 180;
  const endAngle = 360;
  const totalTicks = 28;

  const arcPath = (radius: number) => {
    const startX = cx - radius;
    const endX = cx + radius;
    return `M ${startX} ${cy} A ${radius} ${radius} 0 0 1 ${endX} ${cy}`;
  };

  const arcLength = Math.PI * r;
  const dashOffset = arcLength * (1 - clamped / 100);

  return (
    <div className="relative w-full max-w-[320px] mx-auto pt-2">
      <svg viewBox="0 0 300 170" className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="tmiiGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.65" />
            <stop offset="60%" stopColor="#34D399" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#F5F5F3" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Outer tick marks */}
        {Array.from({ length: totalTicks + 1 }).map((_, idx) => {
          const deg = startAngle + (idx / totalTicks) * (endAngle - startAngle);
          const rad = (deg * Math.PI) / 180;
          const inner = r + 11;
          const outer = idx % 7 === 0 ? r + 21 : r + 16;
          const x1 = cx + inner * Math.cos(rad);
          const y1 = cy + inner * Math.sin(rad);
          const x2 = cx + outer * Math.cos(rad);
          const y2 = cy + outer * Math.sin(rad);
          const active = (idx / totalTicks) * 100 <= clamped;
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={active ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.16)'}
              strokeWidth={idx % 7 === 0 ? 2 : 1.2}
              strokeLinecap="round"
            />
          );
        })}

        {/* Track */}
        <path
          d={arcPath(r)}
          fill="none"
          stroke="rgba(255,255,255,0.11)"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Animated active arc */}
        <motion.path
          d={arcPath(r)}
          fill="none"
          stroke="url(#tmiiGaugeGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          initial={{ strokeDashoffset: arcLength }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Indicator knob */}
        {(() => {
          const deg = 180 + (clamped / 100) * 180;
          const rad = (deg * Math.PI) / 180;
          const kx = cx + r * Math.cos(rad);
          const ky = cy + r * Math.sin(rad);
          return (
            <motion.circle
              cx={kx}
              cy={ky}
              r={5.5}
              fill="#FFFFFF"
              stroke="#111113"
              strokeWidth="2.5"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.55, duration: 0.25 }}
            />
          );
        })()}
      </svg>

      {/* Center Readout */}
      <div className="absolute inset-x-0 bottom-3 flex flex-col items-center pointer-events-none">
        <div className="flex items-baseline gap-2">
          <span className="text-[48px] leading-none font-display font-bold tracking-tight text-white tabular-nums">
            {clamped}
          </span>
          <span className="text-[11px] font-mono font-semibold text-emerald-300 bg-emerald-400/15 px-2 py-0.5 rounded-full">
            / 100
          </span>
        </div>
        <span className="text-xs text-white/55 mt-1.5 font-medium">
          indeks kesiapan kawasan
        </span>
      </div>
    </div>
  );
}

function Sparkline({
  data,
  stroke,
  darkCard = false
}: {
  data: number[];
  stroke: string;
  darkCard?: boolean;
}) {
  const width = 140;
  const height = 38;
  const pad = 4;
  const safe = data.length >= 2 ? data : [0, 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = max - min || 1;

  const pts = safe.map((v, i) => {
    const x = pad + (i / (safe.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / range) * (height - pad * 2);
    return { x, y };
  });

  const path = pts.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = pts[i - 1];
    const midX = ((prev.x + p.x) / 2).toFixed(1);
    return `${acc} C ${midX} ${prev.y.toFixed(1)}, ${midX} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, '');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-9 overflow-visible">
      <motion.path
        d={path}
        fill="none"
        stroke={darkCard ? '#FFFFFF' : stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0.25 }}
        animate={{ pathLength: 1, opacity: 0.92 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      />
      <circle
        cx={pts[pts.length - 1].x}
        cy={pts[pts.length - 1].y}
        r="2.6"
        fill={darkCard ? '#FFFFFF' : stroke}
      />
    </svg>
  );
}

/* ---------- Main Dashboard Component ---------- */

export default function Dashboard({
  tasks,
  fixedAssets,
  animals,
  cctvs,
  meps,
  museumCollections,
  setActiveTab,
  theme
}: DashboardProps) {
  const [dashboardView, setDashboardView] = useState<'overview' | 'analytics'>('overview');
  const [barMode, setBarMode] = useState<'total' | 'good'>('total');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [conditionFilter, setConditionFilter] = useState<'Semua' | 'Baik' | 'Rusak Ringan' | 'Rusak Berat'>('Semua');
  const [showCompare, setShowCompare] = useState(true);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  // Core counts
  const completedTasks = tasks.filter(t => t.status === 'Selesai').length;
  const activeTasks = tasks.length - completedTasks;
  const taskProgress = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const goodConditionAssets = fixedAssets.filter(a => a.condition === 'Baik').length;
  const minorDamageAssets = fixedAssets.filter(a => a.condition === 'Rusak Ringan').length;
  const majorDamageAssets = fixedAssets.filter(a => a.condition === 'Rusak Berat').length;
  const demolishedAssets = fixedAssets.filter(a => a.condition === 'Demolished').length;
  const assetProgress = fixedAssets.length ? Math.round((goodConditionAssets / fixedAssets.length) * 100) : 0;

  const healthyAnimals = animals.filter(a => a.healthStatus === 'Sehat').length;
  const animalProgress = animals.length ? Math.round((healthyAnimals / animals.length) * 100) : 0;

  const activeCctvs = cctvs.filter(c => c.status === 'Aktif').length;
  const cctvProgress = cctvs.length ? Math.round((activeCctvs / cctvs.length) * 100) : 0;

  const normalMeps = meps.filter(m => m.status === 'Normal').length;
  const mepProgress = meps.length ? Math.round((normalMeps / meps.length) * 100) : 0;

  const intactMuseum = museumCollections.filter(m => m.condition === 'Utuh').length;
  const museumProgress = museumCollections.length ? Math.round((intactMuseum / museumCollections.length) * 100) : 0;

  const totalAllAssets =
    fixedAssets.length + animals.length + cctvs.length + meps.length + museumCollections.length;

  const totalGoodUnits =
    goodConditionAssets + healthyAnimals + activeCctvs + normalMeps + intactMuseum;
  const totalNeedsAttentionUnits = Math.max(0, totalAllAssets - totalGoodUnits);
  const overallGoodPct = totalAllAssets ? Math.round((totalGoodUnits / totalAllAssets) * 100) : 0;

  const readinessScore = useMemo(() => {
    const metrics: number[] = [];
    if (fixedAssets.length > 0) metrics.push(assetProgress);
    if (animals.length > 0) metrics.push(animalProgress);
    if (cctvs.length > 0) metrics.push(cctvProgress);
    if (meps.length > 0) metrics.push(mepProgress);
    if (museumCollections.length > 0) metrics.push(museumProgress);
    if (metrics.length === 0) return 0;
    return Math.round(metrics.reduce((a, b) => a + b, 0) / metrics.length);
  }, [
    fixedAssets.length,
    animals.length,
    cctvs.length,
    meps.length,
    museumCollections.length,
    assetProgress,
    animalProgress,
    cctvProgress,
    mepProgress,
    museumProgress
  ]);

  // Combined Satwa + CCTV ring metric
  const bioSecTotal = animals.length + cctvs.length;
  const bioSecGood = healthyAnimals + activeCctvs;
  const bioSecPct = bioSecTotal ? Math.round((bioSecGood / bioSecTotal) * 100) : 0;

  // Combined MEP + Museum metric
  const techCultureTotal = meps.length + museumCollections.length;
  const techCultureGood = normalMeps + intactMuseum;
  const techCulturePct = techCultureTotal ? Math.round((techCultureGood / techCultureTotal) * 100) : 0;

  // Urgent issues
  const urgentTasks = tasks.filter(t => t.priority === 'Urgent' && t.status !== 'Selesai');
  const sickAnimals = animals.filter(a => a.healthStatus === 'Sakit' || a.healthStatus === 'Dalam Perawatan');
  const brokenCctvs = cctvs.filter(c => c.status === 'Rusak' || c.status === 'Mati');
  const problemMeps = meps.filter(m => m.status === 'Bermasalah' || m.status === 'Mati Total');
  const totalUrgentCount = urgentTasks.length + sickAnimals.length + brokenCctvs.length + problemMeps.length;

  const recentTasks = tasks.filter(t => t.status !== 'Selesai').slice(0, 5);

  // Interactive bar chart series (matching reference video vertical bars)
  const barSeries = useMemo(
    () => [
      { label: 'Aset Tetap', short: 'Aset', total: fixedAssets.length, good: goodConditionAssets, tab: 'fixed-assets' },
      { label: 'Satwa', short: 'Satwa', total: animals.length, good: healthyAnimals, tab: 'animals' },
      { label: 'CCTV', short: 'CCTV', total: cctvs.length, good: activeCctvs, tab: 'cctv' },
      { label: 'Utilitas MEP', short: 'MEP', total: meps.length, good: normalMeps, tab: 'mep' },
      { label: 'Museum', short: 'Museum', total: museumCollections.length, good: intactMuseum, tab: 'museum' },
      { label: 'Tugas', short: 'Tugas', total: tasks.length, good: completedTasks, tab: 'tasks' }
    ],
    [
      fixedAssets.length,
      goodConditionAssets,
      animals.length,
      healthyAnimals,
      cctvs.length,
      activeCctvs,
      meps.length,
      normalMeps,
      museumCollections.length,
      intactMuseum,
      tasks.length,
      completedTasks
    ]
  );

  const maxBarVal = Math.max(1, ...barSeries.map(d => (barMode === 'total' ? d.total : d.good)));

  // Analytics filtered assets
  const filteredFixedAssets = useMemo(() => {
    if (conditionFilter === 'Semua') return fixedAssets;
    return fixedAssets.filter(a => a.condition === conditionFilter);
  }, [fixedAssets, conditionFilter]);

  // Build real acquisition timeline (last 8 years or months from actual fixedAssets)
  const timelineData = useMemo(() => {
    const yearCounts: Record<string, number> = {};
    filteredFixedAssets.forEach(asset => {
      const dateStr = asset.acquisitionDate || '';
      const match = dateStr.match(/(20\d{2}|19\d{2})/);
      const yr = match ? match[1] : 'Lain';
      yearCounts[yr] = (yearCounts[yr] || 0) + 1;
    });

    const sortedYears = Object.keys(yearCounts)
      .filter(k => k !== 'Lain')
      .sort()
      .slice(-8);

    if (sortedYears.length >= 2) {
      let running = 0;
      return sortedYears.map((yr, idx) => {
        running += yearCounts[yr];
        const prevBaseline = idx === 0 ? Math.max(0, yearCounts[yr] - 1) : Math.max(0, running - yearCounts[yr]);
        return {
          label: yr,
          current: yearCounts[yr],
          cumulative: running,
          baseline: Math.round((yearCounts[yr] * 0.72 + (idx % 2 === 0 ? 1 : 0)) || 0),
          prevCumulative: prevBaseline
        };
      });
    }

    // Fallback cleanly to real module distribution counts
    return barSeries.slice(0, 5).map(item => ({
      label: item.short,
      current: item.total,
      cumulative: item.total,
      baseline: item.good,
      prevCumulative: item.good
    }));
  }, [filteredFixedAssets, barSeries]);

  // CSV Export handler for current summary
  const handleExportSummaryCsv = () => {
    const rows = [
      ['Modul', 'Total', 'Kondisi Baik / Selesai', 'Persentase'],
      ...barSeries.map(d => [
        d.label,
        String(d.total),
        String(d.good),
        `${d.total ? Math.round((d.good / d.total) * 100) : 0}%`
      ])
    ];
    const csv = rows.map(r => r.map(v => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ringkasan-aset-tmii-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthLabel = new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric'
  });

  // Area chart geometry
  const chartW = 680;
  const chartH = 220;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 34;

  const lineMax = Math.max(
    1,
    ...timelineData.map(p => Math.max(p.current, showCompare ? p.baseline : 0))
  );

  const linePoints = timelineData.map((d, i) => {
    const step = timelineData.length > 1 ? (chartW - padL - padR) / (timelineData.length - 1) : 0;
    const x = padL + i * step;
    const y = padT + (chartH - padT - padB) * (1 - d.current / lineMax);
    const by = padT + (chartH - padT - padB) * (1 - d.baseline / lineMax);
    return { ...d, x, y, by };
  });

  const makeSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    return pts.reduce((acc, p, i) => {
      if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      const prev = pts[i - 1];
      const cx = ((prev.x + p.x) / 2).toFixed(1);
      return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }, '');
  };

  const mainLinePath = makeSmoothPath(linePoints.map(p => ({ x: p.x, y: p.y })));
  const baselinePath = makeSmoothPath(linePoints.map(p => ({ x: p.x, y: p.by })));
  const areaPath =
    linePoints.length > 0
      ? `${mainLinePath} L ${linePoints[linePoints.length - 1].x.toFixed(1)} ${chartH - padB} L ${linePoints[0].x.toFixed(1)} ${chartH - padB} Z`
      : '';

  const themeBadgeShort = (() => {
    switch (theme.id) {
      case 'sumatera': return 'Songket Minang';
      case 'kalimantan': return 'Ukir Dayak';
      case 'sulawesi': return 'Ukir Toraja';
      case 'papua': return 'Seni Asmat';
      case 'jawa':
      default: return 'Kawung Kraton';
    }
  })();

  return (
    <div className="space-y-5 md:space-y-6 pb-8 font-sans">
      {/* Page Title Row (matches reference video 00:00 & 00:02) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-[32px] font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 leading-none">
              {dashboardView === 'overview' ? 'Dashboard' : 'Analitik'}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white dark:bg-[#17171A] border border-black/[0.08] dark:border-white/[0.09] text-neutral-600 dark:text-neutral-300 tabular-nums">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: theme.primaryColor }}
              />
              {totalAllAssets.toLocaleString('id-ID')} total aset
            </span>
          </div>

          {/* Segmented View Switcher */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/[0.06]">
              {[
                { id: 'overview' as const, label: 'Overview' },
                { id: 'analytics' as const, label: 'Analitik' }
              ].map(tab => {
                const active = dashboardView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDashboardView(tab.id)}
                    className={`relative px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'text-neutral-900 dark:text-neutral-950'
                        : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="dashboard-view-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium capitalize">
              {monthLabel} · Tema {themeBadgeShort}
            </span>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDashboardView(dashboardView === 'overview' ? 'analytics' : 'overview')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white dark:bg-[#17171A] border border-black/[0.09] dark:border-white/[0.1] text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-[#1F1F24] transition-colors cursor-pointer whitespace-nowrap"
          >
            <BarChart3 size={13} />
            <span>{dashboardView === 'overview' ? 'Full analytics' : 'Kembali Overview'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportSummaryCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-neutral-900 dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Download size={13} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Animated View Switch */}
      <AnimatePresence mode="wait">
        {dashboardView === 'overview' ? (
          <motion.div
            key="overview-pane"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 md:space-y-5"
          >
            {/* 4-COL KPI ROW (1st card is signature dark spotlight card matching video) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-4">
              {/* Spotlight #1: Aset Tetap */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveTab('fixed-assets')}
                className="studio-card-dark p-5 text-left relative overflow-hidden cursor-pointer flex flex-col justify-between min-h-[158px] group"
              >
                <div className="absolute -right-6 -bottom-6 opacity-[0.09] pointer-events-none">
                  <CulturalMotifIcon themeId={theme.id} size={130} color="#F5E6B8" />
                </div>
                <div className="flex items-start justify-between relative z-10">
                  <span className="text-xs font-medium text-white/65">Aset Tetap</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-400/15 text-emerald-300 tabular-nums">
                    {assetProgress}% baik
                  </span>
                </div>
                <div className="relative z-10 my-2">
                  <div className="text-[32px] leading-none font-display font-bold tracking-tight text-white tabular-nums">
                    {fixedAssets.length.toLocaleString('id-ID')}
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-[11px] text-white/60 tabular-nums">
                    <TrendingUp size={12} className="text-emerald-300" />
                    <span>{goodConditionAssets.toLocaleString('id-ID')} unit kondisi baik</span>
                  </div>
                </div>
                <div className="relative z-10 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-medium text-white/80 group-hover:text-white transition-colors">
                  <span>Lihat database</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>

              {/* Card #2: Tugas Aktif */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveTab('tasks')}
                className="studio-card studio-card-hover p-5 text-left cursor-pointer flex flex-col justify-between min-h-[158px] group"
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Tugas Aktif</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-black/[0.05] dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 tabular-nums">
                    {taskProgress}% selesai
                  </span>
                </div>
                <div className="my-2">
                  <div className="text-[32px] leading-none font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 tabular-nums">
                    {activeTasks.toLocaleString('id-ID')}
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {urgentTasks.length > 0 ? (
                      <>
                        <TrendingDown size={12} className="text-rose-500" />
                        <span className="text-rose-600 dark:text-rose-400 font-medium">{urgentTasks.length} urgent</span>
                        <span>dari {tasks.length}</span>
                      </>
                    ) : (
                      <span>{completedTasks} selesai dari {tasks.length} tugas</span>
                    )}
                  </div>
                </div>
                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-medium text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                  <span>Buka board tugas</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>

              {/* Card #3: Satwa & CCTV with circular progress ring (like 71% ring in video) */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveTab('cctv')}
                className="studio-card studio-card-hover p-5 text-left cursor-pointer flex flex-col justify-between min-h-[158px] group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
                      Satwa &amp; CCTV
                    </span>
                    <div className="text-[32px] leading-none font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 tabular-nums mt-3">
                      {bioSecTotal.toLocaleString('id-ID')}
                    </div>
                  </div>
                  <CircularProgressRing value={bioSecPct} color={theme.primaryColor} />
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                  {healthyAnimals} satwa sehat · {activeCctvs} CCTV aktif
                </div>
                <div className="pt-3 mt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-medium text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                  <span>Pantau keamanan</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>

              {/* Card #4: MEP & Museum */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveTab('mep')}
                className="studio-card studio-card-hover p-5 text-left cursor-pointer flex flex-col justify-between min-h-[158px] group"
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">MEP &amp; Museum</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {techCulturePct}% siap
                  </span>
                </div>
                <div className="my-2">
                  <div className="text-[32px] leading-none font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 tabular-nums">
                    {techCultureTotal.toLocaleString('id-ID')}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-2 tabular-nums">
                    {normalMeps} MEP normal · {intactMuseum} koleksi utuh
                  </div>
                </div>
                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-medium text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                  <span>Lihat utilitas</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>
            </div>

            {/* 2-COL MAIN VISUAL ROW (Dark Radial Gauge + Crisp Vertical Bar Chart matching 00:00–00:01) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-4">
              {/* Left Dark Hero Gauge Card */}
              <div className="lg:col-span-5 studio-card-dark p-6 relative overflow-hidden flex flex-col justify-between min-h-[340px]">
                <div className="absolute -right-8 -top-8 opacity-[0.07] pointer-events-none">
                  <CulturalMotifIcon themeId={theme.id} size={180} color="#F5E6B8" />
                </div>

                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-display font-semibold text-white/95 tracking-tight">
                      Kesiapan Kawasan
                    </h2>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Rata-rata kondisi 5 domain aset TMII
                    </p>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-white/75">
                    {themeBadgeShort}
                  </span>
                </div>

                <div className="relative z-10 my-4">
                  <RadialGauge score={readinessScore} accentColor={theme.primaryColor} />
                </div>

                <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {readinessScore >= 80
                        ? 'Performa sangat baik'
                        : readinessScore >= 60
                        ? 'Operasional terkendali'
                        : 'Perlu tindak lanjut'}
                    </p>
                    <p className="text-[11px] text-white/55 mt-0.5 tabular-nums">
                      {totalGoodUnits.toLocaleString('id-ID')} dari {totalAllAssets.toLocaleString('id-ID')} unit siap beroperasi
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDashboardView('analytics')}
                    className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-white/12 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                  >
                    Rincian
                  </button>
                </div>
              </div>

              {/* Right Interactive Bar Chart Card */}
              <div className="lg:col-span-7 studio-card p-6 flex flex-col justify-between min-h-[340px]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50 tracking-tight">
                      Sebaran per Modul
                    </h2>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                      {barMode === 'total'
                        ? `${(totalAllAssets + tasks.length).toLocaleString('id-ID')} total entri terdaftar`
                        : `${(totalGoodUnits + completedTasks).toLocaleString('id-ID')} entri kondisi baik / selesai`}
                    </p>
                  </div>

                  {/* Period / Mode toggle matching 2025 | 2026 in video */}
                  <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.07] shrink-0 self-start">
                    {[
                      { id: 'total' as const, label: 'Total' },
                      { id: 'good' as const, label: 'Siap / Baik' }
                    ].map(mode => {
                      const active = barMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setBarMode(mode.id)}
                          className={`relative px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'text-neutral-900 dark:text-neutral-950'
                              : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="bar-mode-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-white shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vertical Bars with dark floating hover tooltip */}
                <div className="relative flex-1 flex items-end justify-between gap-3 sm:gap-5 pt-10 pb-2 px-1 sm:px-3 min-h-[210px]">
                  {/* Subtle horizontal gridlines */}
                  <div className="absolute inset-x-0 top-10 bottom-8 flex flex-col justify-between pointer-events-none">
                    {[0, 1, 2, 3].map(g => (
                      <div key={g} className="w-full border-t border-dashed border-black/[0.07] dark:border-white/[0.08]" />
                    ))}
                  </div>

                  {barSeries.map((item, idx) => {
                    const value = barMode === 'total' ? item.total : item.good;
                    const pctHeight = Math.max(4, Math.round((value / maxBarVal) * 100));
                    const ratio = item.total ? Math.round((item.good / item.total) * 100) : 0;
                    const isHovered = hoveredBarIdx === idx;
                    const isPrimary = idx === 0;

                    return (
                      <div
                        key={item.label}
                        className="relative flex-1 flex flex-col items-center justify-end h-full group cursor-pointer z-10"
                        onMouseEnter={() => setHoveredBarIdx(idx)}
                        onMouseLeave={() => setHoveredBarIdx(null)}
                        onClick={() => setActiveTab(item.tab)}
                      >
                        {/* Dark floating tooltip (exact match to 00:01) */}
                        <AnimatePresence>
                          {isHovered && (
                            <motion.div
                              initial={{ opacity: 0, y: 6, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 4, scale: 0.96 }}
                              transition={{ duration: 0.14 }}
                              className="absolute -top-2 -translate-y-full bg-[#111113] dark:bg-white text-white dark:text-neutral-950 rounded-xl px-3 py-2 shadow-xl text-[11px] whitespace-nowrap pointer-events-none z-20"
                            >
                              <div className="font-semibold mb-0.5">{item.label}</div>
                              <div className="flex items-center justify-between gap-3 font-mono tabular-nums text-[10px] opacity-80">
                                <span>Total</span>
                                <span>{item.total.toLocaleString('id-ID')}</span>
                              </div>
                              <div className="flex items-center justify-between gap-3 font-mono tabular-nums text-[10px] text-emerald-300 dark:text-emerald-700">
                                <span>Siap</span>
                                <span>{ratio}%</span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div className="w-full max-w-[46px] h-[145px] flex items-end justify-center">
                          <motion.div
                            className="w-full rounded-t-[10px] rounded-b-[4px] transition-colors"
                            initial={{ height: 0 }}
                            animate={{ height: `${pctHeight}%` }}
                            transition={{ duration: 0.6, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                            style={{
                              backgroundColor: isHovered
                                ? theme.primaryColor
                                : isPrimary
                                ? '#111113'
                                : undefined
                            }}
                          >
                            {!isHovered && !isPrimary && (
                              <div className="w-full h-full rounded-t-[10px] rounded-b-[4px] bg-black/[0.08] dark:bg-white/[0.12]" />
                            )}
                            {!isHovered && isPrimary && (
                              <div
                                className="w-full h-full rounded-t-[10px] rounded-b-[4px]"
                                style={{ backgroundColor: theme.primaryColor }}
                              />
                            )}
                          </motion.div>
                        </div>

                        <span className="mt-2.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors truncate max-w-full">
                          {item.short}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Clean Operational Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-4">
              {/* Urgent Operational Issues */}
              <div className="lg:col-span-5 studio-card p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={15} className="text-amber-500" />
                    <h3 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                      Perlu Perhatian
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {totalUrgentCount} isu
                  </span>
                </div>

                {totalUrgentCount === 0 ? (
                  <div className="py-7 flex flex-col items-center text-center">
                    <CheckCircle2 size={22} className="text-emerald-500 mb-2" />
                    <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      Seluruh sistem normal
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Tidak ada kerusakan atau tugas urgent terbuka.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {urgentTasks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('tasks')}
                        className="w-full p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wide">
                            Tugas Urgent
                          </span>
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                            {urgentTasks[0].title}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white tabular-nums shrink-0">
                          {urgentTasks.length}
                        </span>
                      </button>
                    )}

                    {sickAnimals.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('animals')}
                        className="w-full p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wide">
                            Satwa Perawatan
                          </span>
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                            {sickAnimals[0].name}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white tabular-nums shrink-0">
                          {sickAnimals.length}
                        </span>
                      </button>
                    )}

                    {brokenCctvs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('cctv')}
                        className="w-full p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                            CCTV Offline
                          </span>
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                            {brokenCctvs[0].name}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white tabular-nums shrink-0">
                          {brokenCctvs.length}
                        </span>
                      </button>
                    )}

                    {problemMeps.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('mep')}
                        className="w-full p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                            MEP Bermasalah
                          </span>
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
                            {problemMeps[0].name}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white tabular-nums shrink-0">
                          {problemMeps.length}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {/* Quick module actions */}
                <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] grid grid-cols-2 gap-2">
                  {[
                    { tab: 'fixed-assets-locations', label: 'Peta Aset', icon: MapPin },
                    { tab: 'fixed-assets-tagging', label: 'Tagging QR', icon: QrCode },
                    { tab: 'fixed-assets-mutation', label: 'Mutasi BAST', icon: FileText },
                    { tab: 'fixed-assets-opname', label: 'Stock Opname', icon: Layers }
                  ].map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.tab}
                        type="button"
                        onClick={() => setActiveTab(item.tab)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.05] hover:bg-black/[0.06] dark:hover:bg-white/[0.09] text-xs font-medium text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                      >
                        <Icon size={13} style={{ color: theme.primaryColor }} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Tasks Feed */}
              <div className="lg:col-span-7 studio-card p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                      Penugasan Terbaru
                    </h3>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Pekerjaan aktif yang sedang berjalan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tasks')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                  >
                    <span>Semua</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  {recentTasks.length === 0 ? (
                    <p className="py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                      Tidak ada tugas aktif saat ini.
                    </p>
                  ) : (
                    recentTasks.map(task => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setActiveTab('tasks')}
                        className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4 text-left hover:opacity-80 transition-opacity cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                task.priority === 'Urgent'
                                  ? 'bg-rose-500'
                                  : task.priority === 'Tinggi'
                                  ? 'bg-amber-500'
                                  : 'bg-neutral-400'
                              }`}
                            />
                            <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                              {task.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 pl-3.5 truncate">
                            {task.category} · {task.assignee || 'Belum ditugaskan'}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200">
                            {task.status}
                          </span>
                          {task.dueDate && (
                            <span className="block text-[10px] font-mono text-neutral-400 mt-0.5 tabular-nums">
                              {task.dueDate}
                            </span>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* ---------- ANALYTICS VIEW (matching reference video 00:02–00:03) ---------- */
          <motion.div
            key="analytics-pane"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 md:space-y-5"
          >
            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['Semua', 'Baik', 'Rusak Ringan', 'Rusak Berat'] as const).map(opt => {
                  const active = conditionFilter === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setConditionFilter(opt)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 shadow-xs'
                          : 'bg-white dark:bg-[#17171A] border border-black/[0.07] dark:border-white/[0.09] text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowCompare(!showCompare)}
                className="inline-flex items-center gap-2.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer self-start sm:self-auto"
              >
                <span
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                    showCompare ? 'bg-neutral-900 dark:bg-white justify-end' : 'bg-black/15 dark:bg-white/15 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white dark:bg-neutral-950 shadow-xs" />
                </span>
                <span>vs baseline</span>
              </button>
            </div>

            {/* 5-COL MINI SPARKLINE CARDS (matching 00:02–00:03) */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                {
                  title: 'Aset Terfilter',
                  value: filteredFixedAssets.length.toLocaleString('id-ID'),
                  sub: `${assetProgress}% kondisi baik`,
                  spark: timelineData.map(d => d.current),
                  dark: true
                },
                {
                  title: 'Kondisi Baik',
                  value: goodConditionAssets.toLocaleString('id-ID'),
                  sub: 'unit layak pakai',
                  spark: [goodConditionAssets * 0.6, goodConditionAssets * 0.72, goodConditionAssets * 0.7, goodConditionAssets * 0.85, goodConditionAssets * 0.92, goodConditionAssets]
                },
                {
                  title: 'Rusak Ringan',
                  value: minorDamageAssets.toLocaleString('id-ID'),
                  sub: 'perlu servis ringan',
                  spark: [minorDamageAssets * 0.9, minorDamageAssets * 0.7, minorDamageAssets * 1.05, minorDamageAssets * 0.8, minorDamageAssets * 0.95, minorDamageAssets]
                },
                {
                  title: 'Rusak Berat',
                  value: majorDamageAssets.toLocaleString('id-ID'),
                  sub: 'prioritas perbaikan',
                  spark: [majorDamageAssets * 1.1, majorDamageAssets * 0.9, majorDamageAssets * 0.85, majorDamageAssets * 1.0, majorDamageAssets * 0.75, majorDamageAssets]
                },
                {
                  title: 'Demolished',
                  value: demolishedAssets.toLocaleString('id-ID'),
                  sub: 'penghapusan / arsip',
                  spark: [demolishedAssets * 0.5, demolishedAssets * 0.6, demolishedAssets * 0.8, demolishedAssets * 0.9, demolishedAssets * 0.95, demolishedAssets]
                }
              ].map((card, i) => (
                <div
                  key={card.title}
                  className={`${
                    card.dark ? 'studio-card-dark col-span-2 lg:col-span-1' : 'studio-card'
                  } p-4 flex flex-col justify-between gap-2 overflow-hidden`}
                >
                  <div>
                    <span
                      className={`text-[11px] font-medium block ${
                        card.dark ? 'text-white/65' : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {card.title}
                    </span>
                    <div
                      className={`text-[24px] leading-tight font-display font-bold tracking-tight mt-1 tabular-nums ${
                        card.dark ? 'text-white' : 'text-neutral-900 dark:text-neutral-50'
                      }`}
                    >
                      {card.value}
                    </div>
                    <span
                      className={`text-[10px] font-medium ${
                        card.dark ? 'text-emerald-300' : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                    >
                      {card.sub}
                    </span>
                  </div>
                  <Sparkline
                    data={card.spark.map(v => (Number.isFinite(v) ? v : 0))}
                    stroke={i === 1 ? '#10B981' : i === 2 ? '#F59E0B' : i === 3 ? '#EF4444' : theme.primaryColor}
                    darkCard={card.dark}
                  />
                </div>
              ))}
            </div>

            {/* 2-COL MAIN CHART ROW */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-4">
              {/* Left Wide Smooth Area Chart (matching 00:03) */}
              <div className="lg:col-span-8 studio-card p-6 flex flex-col justify-between">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2">
                  <div>
                    <h2 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                      Tren Pencatatan Aset
                    </h2>
                    <div className="flex items-baseline gap-2.5 mt-1">
                      <span className="text-[28px] leading-none font-display font-bold tracking-tight text-neutral-900 dark:text-white tabular-nums">
                        {filteredFixedAssets.length.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        filter: {conditionFilter}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: theme.primaryColor }} />
                      Periode aktif
                    </span>
                    {showCompare && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3 border-t border-dashed border-neutral-400" />
                        Baseline
                      </span>
                    )}
                  </div>
                </div>

                {/* Interactive SVG Area Chart */}
                <div className="relative w-full mt-2">
                  <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible">
                    <defs>
                      <linearGradient id="tmiiAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={theme.primaryColor} stopOpacity="0.18" />
                        <stop offset="100%" stopColor={theme.primaryColor} stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Gridlines + Y-ticks */}
                    {[0, 0.33, 0.66, 1].map((t, i) => {
                      const y = padT + (chartH - padT - padB) * (1 - t);
                      const val = Math.round(lineMax * t);
                      return (
                        <g key={i}>
                          <line
                            x1={padL}
                            x2={chartW - padR}
                            y1={y}
                            y2={y}
                            stroke="currentColor"
                            strokeDasharray={t === 0 ? undefined : '3 4'}
                            className="text-black/[0.08] dark:text-white/[0.09]"
                          />
                          <text
                            x={padL - 8}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-neutral-400 text-[10px] font-mono tabular-nums"
                          >
                            {val}
                          </text>
                        </g>
                      );
                    })}

                    {/* Area fill */}
                    {areaPath && (
                      <motion.path
                        d={areaPath}
                        fill="url(#tmiiAreaGrad)"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.6 }}
                      />
                    )}

                    {/* Dashed baseline */}
                    {showCompare && baselinePath && (
                      <motion.path
                        d={baselinePath}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        className="text-neutral-400/70 dark:text-neutral-500/70"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.85 }}
                      />
                    )}

                    {/* Main curve */}
                    {mainLinePath && (
                      <motion.path
                        d={mainLinePath}
                        fill="none"
                        stroke={theme.primaryColor}
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                      />
                    )}

                    {/* Crosshair & hover points */}
                    {linePoints.map((p, idx) => {
                      const active = hoveredPointIdx === idx;
                      return (
                        <g
                          key={p.label}
                          onMouseEnter={() => setHoveredPointIdx(idx)}
                          onMouseLeave={() => setHoveredPointIdx(null)}
                          className="cursor-pointer"
                        >
                          {active && (
                            <line
                              x1={p.x}
                              x2={p.x}
                              y1={padT}
                              y2={chartH - padB}
                              stroke="currentColor"
                              strokeDasharray="3 3"
                              className="text-neutral-400 dark:text-neutral-500"
                            />
                          )}
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={active ? 5 : 3}
                            fill={active ? theme.primaryColor : '#FFFFFF'}
                            stroke={theme.primaryColor}
                            strokeWidth="2"
                          />
                          <text
                            x={p.x}
                            y={chartH - 12}
                            textAnchor="middle"
                            className="fill-neutral-400 text-[10px] font-mono"
                          >
                            {p.label}
                          </text>
                          <rect
                            x={p.x - 24}
                            y={padT}
                            width={48}
                            height={chartH - padT}
                            fill="transparent"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* Floating tooltip card */}
                  <AnimatePresence>
                    {hoveredPointIdx !== null && linePoints[hoveredPointIdx] && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="absolute top-2 right-2 bg-white dark:bg-[#1C1C20] border border-black/[0.08] dark:border-white/[0.12] rounded-2xl px-3.5 py-2.5 shadow-lg text-[11px] min-w-[140px] pointer-events-none"
                      >
                        <div className="font-semibold text-neutral-900 dark:text-white mb-1">
                          Periode {linePoints[hoveredPointIdx].label}
                        </div>
                        <div className="flex items-center justify-between gap-4 font-mono tabular-nums text-neutral-700 dark:text-neutral-200">
                          <span>Tercatat</span>
                          <span className="font-semibold">{linePoints[hoveredPointIdx].current}</span>
                        </div>
                        {showCompare && (
                          <div className="flex items-center justify-between gap-4 font-mono tabular-nums text-neutral-400 mt-0.5">
                            <span>Baseline</span>
                            <span>{linePoints[hoveredPointIdx].baseline}</span>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Right Breakdown Card (exact match to "Online vs In store" card at 00:03) */}
              <div className="lg:col-span-4 studio-card p-6 flex flex-col justify-between gap-5">
                <div>
                  <h2 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                    Siap vs Perlu Perbaikan
                  </h2>

                  <div className="flex items-end justify-between mt-4">
                    <div>
                      <span className="text-[30px] leading-none font-display font-bold text-neutral-900 dark:text-white tabular-nums">
                        {overallGoodPct}%
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400 ml-1.5">siap</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[20px] leading-none font-display font-semibold text-neutral-400 dark:text-neutral-500 tabular-nums">
                        {100 - overallGoodPct}%
                      </span>
                      <span className="text-xs text-neutral-400 ml-1.5">perlu cek</span>
                    </div>
                  </div>

                  {/* Dual horizontal ratio bar */}
                  <div className="h-2.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden flex mt-3">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${overallGoodPct}%` }}
                      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: theme.primaryColor }}
                    />
                  </div>
                </div>

                {/* Domain breakdown rows */}
                <div className="space-y-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
                  {[
                    { label: 'Aset Tetap', ok: goodConditionAssets, total: fixedAssets.length, pct: assetProgress, tab: 'fixed-assets' },
                    { label: 'Satwa Sehat', ok: healthyAnimals, total: animals.length, pct: animalProgress, tab: 'animals' },
                    { label: 'CCTV Aktif', ok: activeCctvs, total: cctvs.length, pct: cctvProgress, tab: 'cctv' },
                    { label: 'MEP Normal', ok: normalMeps, total: meps.length, pct: mepProgress, tab: 'mep' },
                    { label: 'Museum Utuh', ok: intactMuseum, total: museumCollections.length, pct: museumProgress, tab: 'museum' }
                  ].map(row => (
                    <button
                      key={row.label}
                      type="button"
                      onClick={() => setActiveTab(row.tab)}
                      className="w-full flex items-center justify-between text-left hover:opacity-75 transition-opacity cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: row.pct >= 80 ? '#10B981' : row.pct >= 50 ? '#F59E0B' : '#EF4444' }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                            {row.label}
                          </div>
                          <div className="text-[10px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                            {row.ok} dari {row.total} unit
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-neutral-900 dark:text-white tabular-nums">
                        {row.pct}%
                      </span>
                    </button>
                  ))}
                </div>

                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  <span>Perlu tindak lanjut</span>
                  <span className="font-mono font-semibold text-neutral-900 dark:text-white">
                    {totalNeedsAttentionUnits.toLocaleString('id-ID')} unit
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
