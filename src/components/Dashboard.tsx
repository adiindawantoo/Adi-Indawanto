import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  FileWarning,
  Clock,
  Layers,
  ShieldCheck,
  QrCode,
  ArrowUpRight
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
import {
  PER51_PORTFOLIO_STATUSES,
  PER51_ASSET_CLASSES,
  PER51_OWNERSHIP_GROUPS,
  PER51_TAGGING_OPTIONS,
  PER51_DISPOSAL_STAGES,
  Per51PortfolioCode,
  Per51AssetClass,
  Per51OwnershipGroup,
  Per51TaggingFilter,
  getAssetPortfolioStatus,
  getAssetClassPer51,
  getOwnershipGroup,
  isZombieAsset,
  isAssetTagged,
  getAssetDisposalStage,
  isIdleOver12Months,
  getAssetBookValue,
  formatCompactRupiah
} from '../lib/per51';

interface DashboardProps {
  tasks: UserTask[];
  fixedAssets: FixedAsset[];
  animals?: AnimalAsset[];
  cctvs?: CctvAsset[];
  meps?: MepAsset[];
  museumCollections?: MuseumCollection[];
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
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute text-[10px] font-mono font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

function PortfolioDonutChart({
  segments,
  totalUnits,
  activeCode,
  onSelect
}: {
  segments: { code: Per51PortfolioCode; shortLabel: string; count: number; pct: number; color: string; bookValue: number }[];
  totalUnits: number;
  activeCode: 'Semua' | Per51PortfolioCode;
  onSelect: (code: Per51PortfolioCode) => void;
}) {
  const size = 180;
  const stroke = 24;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  let cumulative = 0;
  const arcs = segments.map(seg => {
    const fraction = totalUnits > 0 ? seg.count / totalUnits : 0;
    const len = fraction * circ;
    const dashOffset = -cumulative;
    cumulative += len;
    return { ...seg, len, dashOffset };
  });

  const activeSeg = activeCode !== 'Semua' ? segments.find(s => s.code === activeCode) : null;

  return (
    <div className="relative w-[178px] h-[178px] mx-auto shrink-0 flex items-center justify-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-white/[0.08]"
        />
        {totalUnits > 0 &&
          arcs.map(arc => {
            if (arc.count === 0) return null;
            const isDimmed = activeCode !== 'Semua' && activeCode !== arc.code;
            return (
              <motion.circle
                key={arc.code}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={arc.color}
                strokeWidth={activeCode === arc.code ? stroke + 4 : stroke}
                strokeDasharray={`${Math.max(2, arc.len - 2)} ${circ}`}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="butt"
                initial={{ opacity: 0 }}
                animate={{ opacity: isDimmed ? 0.3 : 1 }}
                transition={{ duration: 0.45 }}
                onClick={() => onSelect(arc.code)}
                className="cursor-pointer transition-all"
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
        <span className="text-[10px] uppercase tracking-wider font-semibold text-white/50">
          {activeSeg ? activeSeg.shortLabel : 'Total'}
        </span>
        <span className="text-2xl font-display font-bold text-white tabular-nums leading-tight mt-0.5">
          {(activeSeg ? activeSeg.count : totalUnits).toLocaleString('id-ID')}
        </span>
        <span className="text-[10px] font-mono text-white/55 tabular-nums">
          {activeSeg ? `${activeSeg.pct}% portofolio` : 'unit aset'}
        </span>
      </div>
    </div>
  );
}

function SlicerPill({
  label,
  value,
  onChange,
  options,
  active
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  active: boolean;
}) {
  return (
    <div
      className={`relative inline-flex items-center rounded-full border transition-colors ${
        active
          ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white'
          : 'bg-white text-neutral-700 border-black/[0.08] hover:border-black/[0.18] dark:bg-[#17171A] dark:text-neutral-200 dark:border-white/[0.1]'
      }`}
    >
      <label className="sr-only">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        aria-label={label}
        className={`appearance-none bg-transparent pl-3.5 pr-8 py-2 text-[11.5px] font-semibold rounded-full focus:outline-none cursor-pointer max-w-[235px] truncate ${
          active
            ? 'text-white dark:text-neutral-950'
            : 'text-neutral-800 dark:text-neutral-100'
        }`}
      >
        {options.map(opt => (
          <option
            key={opt.value}
            value={opt.value}
            className="text-neutral-900 bg-white dark:bg-[#17171A] dark:text-neutral-100"
          >
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={13}
        className={`absolute right-3 pointer-events-none ${
          active ? 'text-white/80 dark:text-neutral-700' : 'text-neutral-400'
        }`}
      />
    </div>
  );
}

/* ---------- Main Dashboard Component ---------- */

export default function Dashboard({
  tasks,
  fixedAssets,
  setActiveTab,
  theme
}: DashboardProps) {
  const [dashboardView, setDashboardView] = useState<'overview' | 'analytics'>('overview');

  // 4 Interactive PER-51 Cross-Filtering Slicers
  const [slicerPortfolio, setSlicerPortfolio] = useState<'Semua' | Per51PortfolioCode>('Semua');
  const [slicerClass, setSlicerClass] = useState<'Semua' | Per51AssetClass>('Semua');
  const [slicerOwnership, setSlicerOwnership] = useState<'Semua' | Per51OwnershipGroup>('Semua');
  const [slicerTagging, setSlicerTagging] = useState<'Semua' | Per51TaggingFilter>('Semua');

  // Analytics toggle & hover
  const [analyticsMetric, setAnalyticsMetric] = useState<'count' | 'bookValue'>('count');
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const currentYearMonth = new Date().toISOString().slice(0, 7);

  const hasActiveSlicer =
    slicerPortfolio !== 'Semua' ||
    slicerClass !== 'Semua' ||
    slicerOwnership !== 'Semua' ||
    slicerTagging !== 'Semua';

  const resetAllSlicers = () => {
    setSlicerPortfolio('Semua');
    setSlicerClass('Semua');
    setSlicerOwnership('Semua');
    setSlicerTagging('Semua');
  };

  // Enrich every Fixed Asset once with deterministic PER-51 metadata & NBV
  const enrichedAssets = useMemo(() => {
    const now = new Date();
    return fixedAssets.map(asset => {
      const portfolio = getAssetPortfolioStatus(asset);
      const assetClass = getAssetClassPer51(asset);
      const ownershipGroup = getOwnershipGroup(asset);
      const tagged = isAssetTagged(asset);
      const zombie = isZombieAsset(asset);
      const disposalStage = getAssetDisposalStage(asset);
      const idleOver12m = isIdleOver12Months(asset, now);
      const bookValue = getAssetBookValue(asset, currentYearMonth);
      return {
        raw: asset,
        portfolio,
        assetClass,
        ownershipGroup,
        tagged,
        zombie,
        disposalStage,
        idleOver12m,
        bookValue
      };
    });
  }, [fixedAssets, currentYearMonth]);

  // Apply 4 cross-filter slicers
  const filteredAssets = useMemo(() => {
    return enrichedAssets.filter(item => {
      if (slicerPortfolio !== 'Semua' && item.portfolio !== slicerPortfolio) return false;
      if (slicerClass !== 'Semua' && item.assetClass !== slicerClass) return false;
      if (slicerOwnership !== 'Semua' && item.ownershipGroup !== slicerOwnership) return false;
      if (slicerTagging === 'Sudah Ter-tag' && !item.tagged) return false;
      if (slicerTagging === 'Belum Ter-tag' && item.tagged) return false;
      if (slicerTagging === 'Zombie Asset (Rp0/Rp1)' && !item.zombie) return false;
      return true;
    });
  }, [enrichedAssets, slicerPortfolio, slicerClass, slicerOwnership, slicerTagging]);

  // KPI #1: Total Aset Tetap
  const totalFilteredCount = filteredAssets.length;
  const totalBookValue = useMemo(
    () => filteredAssets.reduce((sum, a) => sum + a.bookValue, 0),
    [filteredAssets]
  );
  const totalAcquisitionCost = useMemo(
    () => filteredAssets.reduce((sum, a) => sum + (Number(a.raw.acquisitionCost) || 0), 0),
    [filteredAssets]
  );
  const goodConditionCount = useMemo(
    () => filteredAssets.filter(a => a.raw.condition === 'Baik' && a.raw.status !== 'Dihapuskan').length,
    [filteredAssets]
  );
  const goodConditionPct = totalFilteredCount
    ? Math.round((goodConditionCount / totalFilteredCount) * 100)
    : 0;

  // KPI #2: Rasio Tagging & Registrasi
  const taggedCount = useMemo(() => filteredAssets.filter(a => a.tagged).length, [filteredAssets]);
  const untaggedCount = totalFilteredCount - taggedCount;
  const zombieCount = useMemo(() => filteredAssets.filter(a => a.zombie).length, [filteredAssets]);
  const taggedPct = totalFilteredCount ? Math.round((taggedCount / totalFilteredCount) * 100) : 0;

  // KPI #3: Aset Evaluasi / Idle (Status D)
  const statusDAssets = useMemo(() => filteredAssets.filter(a => a.portfolio === 'D'), [filteredAssets]);
  const idleOver12mCount = useMemo(() => statusDAssets.filter(a => a.idleOver12m).length, [statusDAssets]);

  // KPI #4: Task Management (only Fixed Asset + Umum tasks? Prompt asks general Task Management stats: "X selesai dari Y tugas (Z%)")
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Selesai').length;
  const activeTasks = totalTasks - completedTasks;
  const taskProgressPct = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const overdueTasks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return tasks.filter(t => {
      if (t.status === 'Selesai' || !t.dueDate) return false;
      const due = new Date(t.dueDate);
      return !Number.isNaN(due.getTime()) && due < today;
    });
  }, [tasks]);

  // Portfolio Matrix (Status A / B / C / D)
  const portfolioMatrix = useMemo(() => {
    return PER51_PORTFOLIO_STATUSES.map(meta => {
      const items = filteredAssets.filter(a => a.portfolio === meta.code);
      const count = items.length;
      const bookValue = items.reduce((s, a) => s + a.bookValue, 0);
      const pct = totalFilteredCount ? Math.round((count / totalFilteredCount) * 100) : 0;
      return {
        ...meta,
        count,
        bookValue,
        pct
      };
    });
  }, [filteredAssets, totalFilteredCount]);

  // Pipeline Status Disposal & Penghapusbukuan (includes Demolished & Non-Aktif & Dihapuskan)
  const disposalPipeline = useMemo(() => {
    return PER51_DISPOSAL_STAGES.map(stage => {
      const items = filteredAssets.filter(a => a.disposalStage === stage);
      return {
        stage,
        count: items.length,
        bookValue: items.reduce((s, a) => s + a.bookValue, 0)
      };
    });
  }, [filteredAssets]);

  const pendingDisposalCount = useMemo(
    () =>
      disposalPipeline
        .filter(d => d.stage !== 'Sudah Hapus Buku (Arsip)')
        .reduce((s, d) => s + d.count, 0),
    [disposalPipeline]
  );

  // Analytics: 8 PER-51 Asset Class breakdown
  const classBreakdown = useMemo(() => {
    return PER51_ASSET_CLASSES.map(cls => {
      const items = filteredAssets.filter(a => a.assetClass === cls);
      return {
        assetClass: cls,
        count: items.length,
        bookValue: items.reduce((s, a) => s + a.bookValue, 0),
        acquisitionCost: items.reduce((s, a) => s + (Number(a.raw.acquisitionCost) || 0), 0),
        goodCount: items.filter(a => a.raw.condition === 'Baik').length
      };
    }).sort((a, b) => (analyticsMetric === 'count' ? b.count - a.count : b.bookValue - a.bookValue));
  }, [filteredAssets, analyticsMetric]);

  const maxClassValue = Math.max(
    1,
    ...classBreakdown.map(c => (analyticsMetric === 'count' ? c.count : c.bookValue))
  );

  // Analytics: Acquisition Year Timeline
  const timelineData = useMemo(() => {
    const byYear: Record<string, { count: number; bookValue: number }> = {};
    filteredAssets.forEach(item => {
      const match = (item.raw.acquisitionDate || '').match(/(19\d{2}|20\d{2})/);
      const yr = match ? match[1] : null;
      if (!yr) return;
      if (!byYear[yr]) byYear[yr] = { count: 0, bookValue: 0 };
      byYear[yr].count += 1;
      byYear[yr].bookValue += item.bookValue;
    });

    const years = Object.keys(byYear).sort().slice(-8);
    if (years.length === 0) {
      return [{ label: '2026', value: 0, count: 0, bookValue: 0 }];
    }
    return years.map(yr => ({
      label: yr,
      value: analyticsMetric === 'count' ? byYear[yr].count : byYear[yr].bookValue,
      count: byYear[yr].count,
      bookValue: byYear[yr].bookValue
    }));
  }, [filteredAssets, analyticsMetric]);

  const monthLabel = new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric'
  });

  // Area chart geometry
  const chartW = 680;
  const chartH = 220;
  const padL = 44;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const lineMax = Math.max(1, ...timelineData.map(d => d.value));

  const linePoints = timelineData.map((d, i) => {
    const step = timelineData.length > 1 ? (chartW - padL - padR) / (timelineData.length - 1) : 0;
    const x = timelineData.length > 1 ? padL + i * step : chartW / 2;
    const y = padT + (chartH - padT - padB) * (1 - d.value / lineMax);
    return { ...d, x, y };
  });

  const smoothLine = linePoints.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    const prev = linePoints[i - 1];
    const cx = ((prev.x + p.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }, '');

  const areaPath =
    linePoints.length > 1
      ? `${smoothLine} L ${linePoints[linePoints.length - 1].x.toFixed(1)} ${chartH - padB} L ${linePoints[0].x.toFixed(1)} ${chartH - padB} Z`
      : '';

  const totalPendingActions = idleOver12mCount + pendingDisposalCount + overdueTasks.length;

  return (
    <div className="space-y-4 md:space-y-5 pb-8 font-sans">
      {/* Page Title Row */}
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
              {totalFilteredCount.toLocaleString('id-ID')} aset tetap
              {hasActiveSlicer ? ` / ${fixedAssets.length.toLocaleString('id-ID')}` : ''}
            </span>
          </div>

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
              {monthLabel}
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
            <span>{dashboardView === 'overview' ? 'Analitik Kelas' : 'Kembali Overview'}</span>
          </button>
        </div>
      </div>

      {/* 4 Interactive Cross-Filter Slicer Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5" id="dashboard-slicers">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 pr-1">
          <SlidersHorizontal size={13} />
          <span>Filter:</span>
        </div>

        <SlicerPill
          label="Status Portofolio (PER-51)"
          value={slicerPortfolio}
          onChange={v => setSlicerPortfolio(v as any)}
          active={slicerPortfolio !== 'Semua'}
          options={[
            { value: 'Semua', label: 'Portofolio: Semua' },
            ...PER51_PORTFOLIO_STATUSES.map(p => ({ value: p.code, label: p.filterLabel }))
          ]}
        />

        <SlicerPill
          label="Kelas Aset (PER-51 Pasal 5)"
          value={slicerClass}
          onChange={v => setSlicerClass(v as any)}
          active={slicerClass !== 'Semua'}
          options={[
            { value: 'Semua', label: 'Kelas Aset: Semua' },
            ...PER51_ASSET_CLASSES.map(c => ({ value: c, label: c }))
          ]}
        />

        <SlicerPill
          label="Status Kepemilikan"
          value={slicerOwnership}
          onChange={v => setSlicerOwnership(v as any)}
          active={slicerOwnership !== 'Semua'}
          options={[
            { value: 'Semua', label: 'Kepemilikan: Semua' },
            ...PER51_OWNERSHIP_GROUPS.map(o => ({ value: o, label: o }))
          ]}
        />

        <SlicerPill
          label="Status Tagging"
          value={slicerTagging}
          onChange={v => setSlicerTagging(v as any)}
          active={slicerTagging !== 'Semua'}
          options={[
            { value: 'Semua', label: 'Tagging: Semua' },
            ...PER51_TAGGING_OPTIONS.map(t => ({ value: t, label: t }))
          ]}
        />

        {hasActiveSlicer && (
          <button
            type="button"
            onClick={resetAllSlicers}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}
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
            {/* 4 Executive Scorecard KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-4">
              {/* KPI #1: Total Aset Tetap (Dark Spotlight Card) */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveTab('fixed-assets')}
                className="studio-card-dark p-5 text-left relative overflow-hidden cursor-pointer flex flex-col justify-between min-h-[168px] group"
              >
                <div className="absolute -right-6 -bottom-6 opacity-[0.25] pointer-events-none">
                  <CulturalMotifIcon themeId={theme.id} size={130} color="#F5E6B8" />
                </div>
                <div className="flex items-start justify-between relative z-10 gap-2">
                  <span className="text-xs font-medium text-white/70">Total Aset Tetap</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-400/15 text-emerald-300 tabular-nums shrink-0">
                    {goodConditionPct}% baik
                  </span>
                </div>
                <div className="relative z-10 my-2">
                  <div className="text-[32px] leading-none font-display font-bold tracking-tight text-white tabular-nums">
                    {totalFilteredCount.toLocaleString('id-ID')}
                  </div>
                  <div className="flex flex-col gap-0.5 mt-2 text-[11px] text-white/65 tabular-nums">
                    <span className="font-mono font-semibold text-white/90" title={`Nilai Buku: Rp ${Math.round(totalBookValue).toLocaleString('id-ID')}`}>
                      NB: {formatCompactRupiah(totalBookValue)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck size={11} className="text-emerald-300 shrink-0" />
                      {goodConditionCount.toLocaleString('id-ID')} unit clean &amp; clear
                    </span>
                  </div>
                </div>
                <div className="relative z-10 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-medium text-white/80 group-hover:text-white transition-colors">
                  <span>Lihat database</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>

              {/* KPI #2: Rasio Tagging & Registrasi */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveTab('fixed-assets-tagging')}
                className="studio-card studio-card-hover p-5 text-left cursor-pointer flex flex-col justify-between min-h-[168px] group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
                      Rasio Tagging QR
                    </span>
                    <div className="text-[32px] leading-none font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 tabular-nums mt-3">
                      {taggedPct}%
                    </div>
                  </div>
                  <CircularProgressRing value={taggedPct} color={theme.primaryColor} />
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-2 space-y-0.5 tabular-nums">
                  <div className="flex items-center gap-1">
                    <QrCode size={11} className="text-neutral-400 shrink-0" />
                    <span>{untaggedCount.toLocaleString('id-ID')} belum ter-tag</span>
                  </div>
                  <div className="text-amber-700 dark:text-amber-400 font-medium">
                    {zombieCount.toLocaleString('id-ID')} zombie asset (Rp0/Rp1)
                  </div>
                </div>
                <div className="pt-3 mt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-medium text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                  <span>Buka tagging QR</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>

              {/* KPI #3: Aset Evaluasi / Idle (Status D) */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setSlicerPortfolio(prev => (prev === 'D' ? 'Semua' : 'D'))}
                className={`studio-card studio-card-hover p-5 text-left cursor-pointer flex flex-col justify-between min-h-[168px] group ${
                  slicerPortfolio === 'D' ? 'ring-2 ring-amber-500/60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Evaluasi / Idle (Status D)
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                    {totalFilteredCount ? Math.round((statusDAssets.length / totalFilteredCount) * 100) : 0}%
                  </span>
                </div>
                <div className="my-2">
                  <div className="text-[32px] leading-none font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 tabular-nums">
                    {statusDAssets.length.toLocaleString('id-ID')}
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-[11px] tabular-nums">
                    <Clock size={12} className={idleOver12mCount > 0 ? 'text-rose-500 shrink-0' : 'text-neutral-400 shrink-0'} />
                    <span className={idleOver12mCount > 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-neutral-500 dark:text-neutral-400'}>
                      {idleOver12mCount.toLocaleString('id-ID')} unit &gt;12 bulan tanpa keputusan
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-medium text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                  <span>{slicerPortfolio === 'D' ? 'Tampilkan semua status' : 'Filter Status D'}</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>

              {/* KPI #4: Tugas Aktif (Task Management) */}
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveTab('tasks')}
                className="studio-card studio-card-hover p-5 text-left cursor-pointer flex flex-col justify-between min-h-[168px] group"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Tugas Aktif</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-black/[0.05] dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 tabular-nums shrink-0">
                    {taskProgressPct}% selesai
                  </span>
                </div>
                <div className="my-2">
                  <div className="text-[32px] leading-none font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 tabular-nums">
                    {activeTasks.toLocaleString('id-ID')}
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                    <TrendingUp size={12} className="text-emerald-600 shrink-0" />
                    <span>
                      {completedTasks} selesai dari {totalTasks} tugas ({taskProgressPct}%)
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-medium text-neutral-700 dark:text-neutral-300 group-hover:text-neutral-950 dark:group-hover:text-white transition-colors">
                  <span>Buka board tugas</span>
                  <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </div>
              </motion.button>
            </div>

            {/* 3 Core PER-51 Overview Modules */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-4">
              {/* 1. Matriks Portofolio PER-51 (Donut + Interactive Legend) */}
              <div className="lg:col-span-7 studio-card-dark p-6 relative overflow-hidden flex flex-col justify-between">
                <div className="absolute -right-10 -top-10 opacity-[0.22] pointer-events-none">
                  <CulturalMotifIcon themeId={theme.id} size={185} color="#F5E6B8" />
                </div>

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-display font-semibold text-white tracking-tight">
                      Matriks Portofolio
                    </h2>
                    <p className="text-[11px] text-white/55 mt-0.5">
                      Klik status untuk melakukan cross-filtering seluruh kartu dashboard
                    </p>
                  </div>
                  {slicerPortfolio !== 'Semua' && (
                    <button
                      type="button"
                      onClick={() => setSlicerPortfolio('Semua')}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                    >
                      Semua
                    </button>
                  )}
                </div>

                <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 items-center my-5">
                  <div className="md:col-span-5">
                    <PortfolioDonutChart
                      segments={portfolioMatrix}
                      totalUnits={totalFilteredCount}
                      activeCode={slicerPortfolio}
                      onSelect={code => setSlicerPortfolio(prev => (prev === code ? 'Semua' : code))}
                    />
                  </div>
                  <div className="md:col-span-7 space-y-2.5">
                    {portfolioMatrix.map(item => {
                      const isActive = slicerPortfolio === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => setSlicerPortfolio(prev => (prev === item.code ? 'Semua' : item.code))}
                          className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white/14 border-white/30'
                              : 'bg-white/[0.05] border-white/[0.08] hover:bg-white/[0.10]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="text-xs font-semibold text-white truncate">
                                {item.filterLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 tabular-nums">
                              <span className="text-xs font-bold text-white">
                                {item.count.toLocaleString('id-ID')} unit
                              </span>
                              <span className="text-[10.5px] font-mono text-white/60">
                                ({item.pct}%)
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-2">
                            <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <motion.div
                                className="h-full rounded-full"
                                style={{ backgroundColor: item.color }}
                                initial={{ width: 0 }}
                                animate={{ width: `${item.pct}%` }}
                                transition={{ duration: 0.6 }}
                              />
                            </div>
                            <span className="text-[10.5px] font-mono text-white/70 shrink-0 tabular-nums">
                              {formatCompactRupiah(item.bookValue)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="relative z-10 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/60 tabular-nums">
                  <span>Nilai Perolehan: {formatCompactRupiah(totalAcquisitionCost)}</span>
                  <span className="font-semibold text-white/85">Nilai Buku: {formatCompactRupiah(totalBookValue)}</span>
                </div>
              </div>

              {/* 3. Panel "Perlu Keputusan Direksi" (Action Required - 3 Auto Rows) */}
              <div className="lg:col-span-5 studio-card p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={16} className="text-amber-500 shrink-0" />
                      <h2 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50 tracking-tight">
                        Perlu Keputusan Direksi
                      </h2>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {totalPendingActions} item
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {/* Row 1: Idle (Status D) >12 Bulan */}
                    <button
                      type="button"
                      onClick={() => setSlicerPortfolio('D')}
                      className="w-full p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.045] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer group"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                          <Clock size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                            Aset Idle (Status D) &gt; 12 Bulan
                          </p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                            Menunggu arahan optimalisasi / tindak lanjut
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`font-mono text-lg font-bold tabular-nums ${idleOver12mCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-neutral-400'}`}>
                          {idleOver12mCount}
                        </span>
                        <ArrowUpRight size={14} className="text-neutral-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* Row 2: Usulan Penghapusbukuan */}
                    <button
                      type="button"
                      onClick={() => setActiveTab('fixed-assets')}
                      className="w-full p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.045] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer group"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                          <FileWarning size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                            Paket Usulan Penghapusbukuan
                          </p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                            Usulan, KJPP, dan Proses Dekom / RUPS
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`font-mono text-lg font-bold tabular-nums ${pendingDisposalCount > 0 ? 'text-violet-600 dark:text-violet-400' : 'text-neutral-400'}`}>
                          {pendingDisposalCount}
                        </span>
                        <ArrowUpRight size={14} className="text-neutral-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* Row 3: Tugas Overdue */}
                    <button
                      type="button"
                      onClick={() => setActiveTab('tasks')}
                      className="w-full p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.045] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer group"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                          <AlertTriangle size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                            Tugas Overdue (Lewat Tenggat)
                          </p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                            {overdueTasks.length > 0
                              ? `Prioritas: ${overdueTasks[0].title}`
                              : 'Seluruh tugas berjalan sesuai jadwal'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`font-mono text-lg font-bold tabular-nums ${overdueTasks.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}`}>
                          {overdueTasks.length}
                        </span>
                        <ArrowUpRight size={14} className="text-neutral-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </button>
                  </div>
                </div>

                {totalPendingActions === 0 ? (
                  <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle2 size={14} />
                    <span>Tidak ada keputusan tertunda pada filter ini.</span>
                  </div>
                ) : (
                  <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span>Tersinkronisasi otomatis dengan filter aktif</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('fixed-assets')}
                      className="font-semibold text-neutral-900 dark:text-white hover:underline cursor-pointer"
                    >
                      Kelola →
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Pipeline Status Disposal & Penghapusbukuan */}
            <div className="studio-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers size={16} style={{ color: theme.primaryColor }} />
                    <h2 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50 tracking-tight">
                      Pipeline Status Disposal &amp; Penghapusbukuan
                    </h2>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Pemisahan aset non-aktif (termasuk Demolished &amp; Dihapuskan) sesuai tahapan PER-51
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('fixed-assets')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white cursor-pointer self-start sm:self-auto"
                >
                  <span>Buka Database</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {disposalPipeline.map((stage, idx) => {
                  const toneClasses = [
                    'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/70 dark:border-amber-800/50 text-amber-700 dark:text-amber-300',
                    'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200/70 dark:border-blue-800/50 text-blue-700 dark:text-blue-300',
                    'bg-violet-50/70 dark:bg-violet-950/30 border-violet-200/70 dark:border-violet-800/50 text-violet-700 dark:text-violet-300',
                    'bg-neutral-100/80 dark:bg-white/[0.05] border-black/[0.08] dark:border-white/[0.1] text-neutral-700 dark:text-neutral-300'
                  ][idx];
                  return (
                    <div
                      key={stage.stage}
                      className={`relative p-4 rounded-2xl border ${toneClasses} flex flex-col justify-between min-h-[104px]`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider opacity-80">
                          Tahap {idx + 1}
                        </span>
                        {idx < 3 && (
                          <ArrowRight size={12} className="hidden lg:block opacity-50" />
                        )}
                      </div>
                      <div className="mt-2">
                        <div className="text-2xl font-display font-bold tabular-nums leading-none">
                          {stage.count.toLocaleString('id-ID')}
                          <span className="text-xs font-medium opacity-75 ml-1">unit</span>
                        </div>
                        <p className="text-xs font-semibold mt-1.5 leading-tight">{stage.stage}</p>
                        <p className="text-[10.5px] font-mono opacity-75 mt-1 tabular-nums">
                          {formatCompactRupiah(stage.bookValue)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          /* ================= ANALITIK TAB (100% Fixed Assets PER-51 + Tasks) ================= */
          <motion.div
            key="analytics-pane"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 md:space-y-5"
          >
            {/* Metric Mode Toggle Row */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Distribusi 8 Kelas Aset (PER-51 Pasal 5) dan tren perolehan berdasarkan filter aktif
              </p>
              <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
                {[
                  { id: 'count' as const, label: 'Jumlah Unit' },
                  { id: 'bookValue' as const, label: 'Nilai Buku (Rp)' }
                ].map(opt => {
                  const active = analyticsMetric === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnalyticsMetric(opt.id)}
                      className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'text-neutral-900 dark:text-neutral-950'
                          : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="analytics-metric-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-white shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-4">
              {/* Acquisition Timeline Area Chart */}
              <div className="lg:col-span-7 studio-card p-6">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                      Tren Perolehan Aset Tetap
                    </h2>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                      {analyticsMetric === 'count'
                        ? `${totalFilteredCount.toLocaleString('id-ID')} unit terfilter`
                        : `Total Nilai Buku ${formatCompactRupiah(totalBookValue)}`}
                    </p>
                  </div>
                </div>

                <div className="relative w-full">
                  <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible">
                    <defs>
                      <linearGradient id="per51AreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor={theme.primaryColor} stopOpacity="0.26" />
                        <stop offset="100%" stopColor={theme.primaryColor} stopOpacity="0.01" />
                      </linearGradient>
                    </defs>

                    {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                      const y = padT + (chartH - padT - padB) * (1 - frac);
                      return (
                        <line
                          key={idx}
                          x1={padL}
                          x2={chartW - padR}
                          y1={y}
                          y2={y}
                          stroke="currentColor"
                          strokeDasharray="3 4"
                          className="text-black/[0.08] dark:text-white/[0.09]"
                        />
                      );
                    })}

                    {areaPath && (
                      <path d={areaPath} fill="url(#per51AreaGrad)" />
                    )}

                    {smoothLine && (
                      <motion.path
                        d={smoothLine}
                        fill="none"
                        stroke={theme.primaryColor}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.8 }}
                      />
                    )}

                    {linePoints.map((pt, idx) => (
                      <g key={pt.label}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={hoveredPointIdx === idx ? 6 : 4}
                          fill={theme.primaryColor}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          className="cursor-pointer transition-all"
                          onMouseEnter={() => setHoveredPointIdx(idx)}
                          onMouseLeave={() => setHoveredPointIdx(null)}
                        />
                        <text
                          x={pt.x}
                          y={chartH - 10}
                          textAnchor="middle"
                          className="fill-neutral-500 text-[10px] font-mono"
                        >
                          {pt.label}
                        </text>
                      </g>
                    ))}
                  </svg>

                  {hoveredPointIdx !== null && linePoints[hoveredPointIdx] && (
                    <div className="absolute top-2 right-2 bg-[#111113] dark:bg-white text-white dark:text-neutral-950 rounded-xl px-3 py-2 text-[11px] shadow-lg pointer-events-none tabular-nums">
                      <div className="font-bold font-mono">{linePoints[hoveredPointIdx].label}</div>
                      <div>{linePoints[hoveredPointIdx].count.toLocaleString('id-ID')} unit</div>
                      <div className="opacity-80">{formatCompactRupiah(linePoints[hoveredPointIdx].bookValue)}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* 8 Asset Classes PER-51 Breakdown */}
              <div className="lg:col-span-5 studio-card p-6">
                <div className="mb-4">
                  <h2 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                    8 Kelas Aset (PER-51 Pasal 5)
                  </h2>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Klik kelas aset untuk menerapkan slicer filter
                  </p>
                </div>

                <div className="space-y-2.5">
                  {classBreakdown.map(item => {
                    const val = analyticsMetric === 'count' ? item.count : item.bookValue;
                    const pct = Math.round((val / maxClassValue) * 100);
                    const isSelected = slicerClass === item.assetClass;
                    return (
                      <button
                        key={item.assetClass}
                        type="button"
                        onClick={() => setSlicerClass(prev => (prev === item.assetClass ? 'Semua' : item.assetClass))}
                        className={`w-full text-left p-2.5 rounded-xl transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-black/[0.06] dark:bg-white/[0.1]'
                            : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-neutral-800 dark:text-neutral-100 truncate">
                            {item.assetClass}
                          </span>
                          <span className="font-mono font-bold text-neutral-900 dark:text-white shrink-0 tabular-nums">
                            {analyticsMetric === 'count'
                              ? `${item.count.toLocaleString('id-ID')} unit`
                              : formatCompactRupiah(item.bookValue)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.09] overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: theme.primaryColor }}
                            initial={{ width: 0 }}
                            animate={{ width: `${val > 0 ? Math.max(3, pct) : 0}%` }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Ownership & Task Management Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-4">
              <div className="lg:col-span-6 studio-card p-6">
                <h3 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50 mb-4">
                  Distribusi Kepemilikan (PER-51)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PER51_OWNERSHIP_GROUPS.map(group => {
                    const items = filteredAssets.filter(a => a.ownershipGroup === group);
                    const nb = items.reduce((s, a) => s + a.bookValue, 0);
                    const active = slicerOwnership === group;
                    return (
                      <button
                        key={group}
                        type="button"
                        onClick={() => setSlicerOwnership(prev => (prev === group ? 'Semua' : group))}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-neutral-900 dark:border-white bg-black/[0.05] dark:bg-white/[0.08]'
                            : 'border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-black/[0.04]'
                        }`}
                      >
                        <div className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 leading-snug">
                          {group}
                        </div>
                        <div className="text-2xl font-display font-bold text-neutral-900 dark:text-white mt-2 tabular-nums">
                          {items.length.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[10.5px] font-mono text-neutral-500 dark:text-neutral-400 mt-1 tabular-nums">
                          {formatCompactRupiah(nb)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6 studio-card p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-display font-semibold text-neutral-900 dark:text-neutral-50">
                      Ringkasan Task Management
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tasks')}
                      className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:underline cursor-pointer"
                    >
                      Buka Board →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(['Belum Dimulai', 'Sedang Berjalan', 'Ditunda', 'Selesai'] as const).map(status => {
                      const count = tasks.filter(t => t.status === status).length;
                      return (
                        <div
                          key={status}
                          className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.07]"
                        >
                          <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 font-medium truncate">
                            {status}
                          </div>
                          <div className="text-xl font-display font-bold text-neutral-900 dark:text-white mt-1 tabular-nums">
                            {count}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                  <span>Progres penyelesaian: <strong className="text-neutral-900 dark:text-white">{completedTasks}/{totalTasks} ({taskProgressPct}%)</strong></span>
                  <span className={overdueTasks.length > 0 ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-emerald-600'}>
                    {overdueTasks.length} overdue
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
