import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  RotateCcw,
  Download,
  Upload,
  Sparkles,
  CheckCircle2,
  Clock,
  X,
  SlidersHorizontal,
  ArrowUpRight,
  Target,
  Table2,
  GanttChartSquare,
  ShieldCheck
} from 'lucide-react';
import {
  AppTheme,
  GovernanceDimension,
  MaturityConfig,
  MaturityInitiative,
  MaturityQuarter,
  MaturityStatus,
  MaturityYearPhase
} from '../types';
import {
  calculateMaturityMetrics,
  DEFAULT_MATURITY_CONFIG,
  IAM_MATURITY_SCALE,
  PHASE_OPTIONS,
  QUARTER_OPTIONS
} from '../lib/maturityDefaults';
import { CulturalMotifIcon } from './BatikBackground';

interface MilestonesMaturityProps {
  config: MaturityConfig;
  onSaveConfig: (next: MaturityConfig) => Promise<void> | void;
  isAdmin: boolean;
  theme: AppTheme;
  userEmail?: string | null;
}

const QUARTER_INDEX: Record<MaturityQuarter, number> = {
  Q1: 0,
  Q2: 1,
  Q3: 2,
  Q4: 3
};

function MaturityRadialGauge({
  score,
  accentColor
}: {
  score: number;
  accentColor: string;
}) {
  const clamped = Math.max(0, Math.min(5, score));
  const pct = clamped / 5;
  const cx = 150;
  const cy = 148;
  const r = 104;
  const arcLength = Math.PI * r;
  const dashOffset = arcLength * (1 - pct);
  const startX = cx - r;
  const endX = cx + r;
  const arcPath = `M ${startX} ${cy} A ${r} ${r} 0 0 1 ${endX} ${cy}`;

  return (
    <div className="relative w-full max-w-[320px] mx-auto pt-2">
      <svg viewBox="0 0 300 172" className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="maturityScaleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accentColor} />
            <stop offset="55%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#F5F5F3" />
          </linearGradient>
        </defs>

        {/* Scale markers L0..L5 */}
        {[0, 1, 2, 3, 4, 5].map(lvl => {
          const deg = 180 + (lvl / 5) * 180;
          const rad = (deg * Math.PI) / 180;
          const tx1 = cx + (r + 10) * Math.cos(rad);
          const ty1 = cy + (r + 10) * Math.sin(rad);
          const tx2 = cx + (r + 18) * Math.cos(rad);
          const ty2 = cy + (r + 18) * Math.sin(rad);
          const lx = cx + (r + 30) * Math.cos(rad);
          const ly = cy + (r + 30) * Math.sin(rad);
          const reached = clamped >= lvl;
          return (
            <g key={lvl}>
              <line
                x1={tx1}
                y1={ty1}
                x2={tx2}
                y2={ty2}
                stroke={reached ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.2)'}
                strokeWidth={2}
                strokeLinecap="round"
              />
              <text
                x={lx}
                y={ly + 3}
                textAnchor="middle"
                className={`text-[10px] font-mono font-semibold ${
                  reached ? 'fill-white/90' : 'fill-white/35'
                }`}
              >
                L{lvl}
              </text>
            </g>
          );
        })}

        {/* Background Track */}
        <path
          d={arcPath}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Active Sweep */}
        <motion.path
          d={arcPath}
          fill="none"
          stroke="url(#maturityScaleGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          initial={{ strokeDashoffset: arcLength }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Pointer dot */}
        {(() => {
          const deg = 180 + pct * 180;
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
              transition={{ duration: 0.35, delay: 0.3 }}
            />
          );
        })()}
      </svg>

      {/* Center Readout */}
      <div className="absolute inset-x-0 bottom-3 flex flex-col items-center pointer-events-none">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[46px] leading-none font-display font-bold tracking-tight text-white tabular-nums">
            {clamped.toFixed(2).replace('.', ',')}
          </span>
          <span className="text-xs font-mono text-white/55">/ 5,0</span>
        </div>
        <span className="text-[11px] text-emerald-300 font-semibold mt-1">
          Tingkat {Math.floor(Math.min(5, clamped))} · {IAM_MATURITY_SCALE[Math.floor(Math.min(5, clamped))]?.label}
        </span>
      </div>
    </div>
  );
}

export default function MilestonesMaturity({
  config,
  onSaveConfig,
  isAdmin,
  theme,
  userEmail
}: MilestonesMaturityProps) {
  const [subTab, setSubTab] = useState<'roadmap' | 'matrix' | 'settings'>('roadmap');
  const [ganttMode, setGanttMode] = useState<'both' | 'gantt'>('both');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<'Semua' | MaturityYearPhase>('Semua');
  const [focusFilter, setFocusFilter] = useState('Semua');
  const [picFilter, setPicFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | MaturityStatus>('Semua');

  // Modals
  const [editingInitiative, setEditingInitiative] = useState<MaturityInitiative | null>(null);
  const [isInitiativeModalOpen, setIsInitiativeModalOpen] = useState(false);
  const [editingDimension, setEditingDimension] = useState<GovernanceDimension | null>(null);
  const [isDimensionModalOpen, setIsDimensionModalOpen] = useState(false);

  // Toast / status message inside module
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initiative form draft
  const [formTitle, setFormTitle] = useState('');
  const [formPhase, setFormPhase] = useState<MaturityYearPhase>('2027');
  const [formFocus, setFormFocus] = useState('Tata Kelola');
  const [formPic, setFormPic] = useState('Asset');
  const [formStatus, setFormStatus] = useState<MaturityStatus>('Belum Mulai');
  const [formProgress, setFormProgress] = useState(0);
  const [formStartQ, setFormStartQ] = useState<MaturityQuarter>('Q1');
  const [formEndQ, setFormEndQ] = useState<MaturityQuarter>('Q2');
  const [formWeight, setFormWeight] = useState(10);
  const [formNotes, setFormNotes] = useState('');

  // Dimension form draft
  const [dimName, setDimName] = useState('');
  const [dim2026, setDim2026] = useState('');
  const [dim2027, setDim2027] = useState('');
  const [dim2028, setDim2028] = useState('');
  const [dim2029, setDim2029] = useState('');

  const metrics = useMemo(() => calculateMaturityMetrics(config), [config]);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3200);
  };

  const persist = async (next: MaturityConfig, message?: string) => {
    const stamped: MaturityConfig = {
      ...next,
      updatedAt: new Date().toISOString(),
      updatedBy: userEmail || 'System'
    };
    await onSaveConfig(stamped);
    if (message) notify(message);
  };

  // Dynamic filter dropdown options
  const focusOptions = useMemo(() => {
    return Array.from(new Set(config.initiatives.map(i => i.focus).filter(Boolean))).sort();
  }, [config.initiatives]);

  const picOptions = useMemo(() => {
    return Array.from(new Set(config.initiatives.map(i => i.pic).filter(Boolean))).sort();
  }, [config.initiatives]);

  const filteredInitiatives = useMemo(() => {
    return config.initiatives.filter(item => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.focus.toLowerCase().includes(q) ||
        item.pic.toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q);
      const matchPhase = phaseFilter === 'Semua' || item.phase === phaseFilter;
      const matchFocus = focusFilter === 'Semua' || item.focus === focusFilter;
      const matchPic = picFilter === 'Semua' || item.pic === picFilter;
      const matchStatus = statusFilter === 'Semua' || item.status === statusFilter;
      return matchSearch && matchPhase && matchFocus && matchPic && matchStatus;
    });
  }, [config.initiatives, searchTerm, phaseFilter, focusFilter, picFilter, statusFilter]);

  // Visible Gantt years (always 2027-2029, plus 2030 if any initiative uses it)
  const ganttYears = useMemo<MaturityYearPhase[]>(() => {
    const has2030 = config.initiatives.some(i => i.phase === '2030');
    return has2030 ? ['2027', '2028', '2029', '2030'] : ['2027', '2028', '2029'];
  }, [config.initiatives]);

  // Initiative CRUD Handlers
  const openAddInitiative = (presetPhase: MaturityYearPhase = '2027') => {
    setEditingInitiative(null);
    setFormTitle('');
    setFormPhase(presetPhase);
    setFormFocus('Tata Kelola');
    setFormPic('Asset');
    setFormStatus('Belum Mulai');
    setFormProgress(0);
    setFormStartQ('Q1');
    setFormEndQ('Q2');
    setFormWeight(10);
    setFormNotes('');
    setIsInitiativeModalOpen(true);
  };

  const openEditInitiative = (item: MaturityInitiative) => {
    setEditingInitiative(item);
    setFormTitle(item.title);
    setFormPhase(item.phase);
    setFormFocus(item.focus);
    setFormPic(item.pic);
    setFormStatus(item.status);
    setFormProgress(item.progress);
    setFormStartQ(item.startQuarter);
    setFormEndQ(item.endQuarter);
    setFormWeight(item.weight);
    setFormNotes(item.notes || '');
    setIsInitiativeModalOpen(true);
  };

  const handleSaveInitiative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const startIdx = QUARTER_INDEX[formStartQ];
    const endIdx = QUARTER_INDEX[formEndQ];
    const normalizedEndQ = endIdx < startIdx ? formStartQ : formEndQ;

    let normalizedStatus = formStatus;
    let normalizedProgress = Math.max(0, Math.min(100, Number(formProgress) || 0));
    if (normalizedStatus === 'Selesai') normalizedProgress = 100;
    else if (normalizedProgress >= 100) normalizedStatus = 'Selesai';
    else if (normalizedProgress > 0 && normalizedStatus === 'Belum Mulai') normalizedStatus = 'Berjalan';

    const payload: MaturityInitiative = {
      id: editingInitiative ? editingInitiative.id : `init-${Date.now()}`,
      phase: formPhase,
      focus: formFocus.trim() || 'Umum',
      title: formTitle.trim(),
      pic: formPic.trim() || 'Asset',
      status: normalizedStatus,
      progress: normalizedProgress,
      startQuarter: formStartQ,
      endQuarter: normalizedEndQ,
      weight: Math.max(0, Number(formWeight) || 0),
      notes: formNotes.trim() || undefined
    };

    const nextInitiatives = editingInitiative
      ? config.initiatives.map(i => (i.id === editingInitiative.id ? payload : i))
      : [...config.initiatives, payload];

    await persist(
      { ...config, initiatives: nextInitiatives },
      editingInitiative ? 'Inisiatif diperbarui' : 'Inisiatif baru ditambahkan'
    );
    setIsInitiativeModalOpen(false);
  };

  const handleDeleteInitiative = async (id: string) => {
    if (!window.confirm('Hapus inisiatif roadmap ini?')) return;
    const nextInitiatives = config.initiatives.filter(i => i.id !== id);
    await persist({ ...config, initiatives: nextInitiatives }, 'Inisiatif dihapus');
  };

  const handleQuickProgressChange = async (item: MaturityInitiative, nextProgress: number) => {
    const p = Math.max(0, Math.min(100, nextProgress));
    const nextStatus: MaturityStatus = p >= 100 ? 'Selesai' : p > 0 ? 'Berjalan' : 'Belum Mulai';
    const nextInitiatives = config.initiatives.map(i =>
      i.id === item.id ? { ...i, progress: p, status: nextStatus } : i
    );
    await persist({ ...config, initiatives: nextInitiatives });
  };

  const handleQuickStatusChange = async (item: MaturityInitiative, nextStatus: MaturityStatus) => {
    const nextProgress =
      nextStatus === 'Selesai'
        ? 100
        : nextStatus === 'Belum Mulai'
        ? 0
        : item.progress === 0 || item.progress === 100
        ? 25
        : item.progress;
    const nextInitiatives = config.initiatives.map(i =>
      i.id === item.id ? { ...i, status: nextStatus, progress: nextProgress } : i
    );
    await persist({ ...config, initiatives: nextInitiatives });
  };

  // Governance Matrix CRUD Handlers
  const openAddDimension = () => {
    setEditingDimension(null);
    setDimName('');
    setDim2026('');
    setDim2027('');
    setDim2028('');
    setDim2029('');
    setIsDimensionModalOpen(true);
  };

  const openEditDimension = (dim: GovernanceDimension) => {
    setEditingDimension(dim);
    setDimName(dim.dimension);
    setDim2026(dim.target2026);
    setDim2027(dim.target2027);
    setDim2028(dim.target2028);
    setDim2029(dim.target2029);
    setIsDimensionModalOpen(true);
  };

  const handleSaveDimension = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dimName.trim()) return;
    const payload: GovernanceDimension = {
      id: editingDimension ? editingDimension.id : `dim-${Date.now()}`,
      dimension: dimName.trim(),
      target2026: dim2026.trim(),
      target2027: dim2027.trim(),
      target2028: dim2028.trim(),
      target2029: dim2029.trim()
    };
    const nextDimensions = editingDimension
      ? config.dimensions.map(d => (d.id === editingDimension.id ? payload : d))
      : [...config.dimensions, payload];
    await persist(
      { ...config, dimensions: nextDimensions },
      editingDimension ? 'Dimensi tata kelola diperbarui' : 'Dimensi baru ditambahkan'
    );
    setIsDimensionModalOpen(false);
  };

  const handleDeleteDimension = async (id: string) => {
    if (!window.confirm('Hapus dimensi tata kelola ini?')) return;
    await persist(
      { ...config, dimensions: config.dimensions.filter(d => d.id !== id) },
      'Dimensi dihapus'
    );
  };

  // Reset & Export / Import
  const handleResetDefault = async () => {
    if (!window.confirm('Reset seluruh Roadmap (22 inisiatif) & Matriks Tata Kelola ke data standar awal?')) return;
    await persist(DEFAULT_MATURITY_CONFIG, 'Data dikembalikan ke standar default');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `milestones-kematangan-aset-tmii-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup JSON berhasil diunduh');
  };

  const handleExportCsv = () => {
    const header = ['ID', 'Fase/Tahun', 'Fokus Utama', 'Inisiatif', 'PIC', 'Status', 'Progres (%)', 'Mulai', 'Selesai', 'Bobot', 'Catatan'];
    const rows = config.initiatives.map(i => [
      i.id,
      i.phase,
      i.focus,
      i.title,
      i.pic,
      i.status,
      String(i.progress),
      i.startQuarter,
      i.endQuarter,
      String(i.weight),
      i.notes || ''
    ]);
    const csv = [header, ...rows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roadmap-kematangan-tmii-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Data CSV berhasil diunduh');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<MaturityConfig>;
        if (!Array.isArray(parsed.initiatives) || !Array.isArray(parsed.dimensions)) {
          throw new Error('Format JSON tidak valid');
        }
        await persist(
          {
            initiatives: parsed.initiatives,
            dimensions: parsed.dimensions,
            weightMode: parsed.weightMode === 'custom' ? 'custom' : 'auto',
            phaseWeights: parsed.phaseWeights || DEFAULT_MATURITY_CONFIG.phaseWeights
          },
          'Data JSON berhasil diimpor'
        );
      } catch (err: any) {
        alert(`Gagal impor JSON: ${err.message || 'File tidak valid'}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const statusPillStyle = (status: MaturityStatus) => {
    if (status === 'Selesai') {
      return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    }
    if (status === 'Berjalan') {
      return 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/20';
    }
    return 'bg-black/[0.05] dark:bg-white/[0.07] text-neutral-600 dark:text-neutral-300 border-black/[0.06] dark:border-white/[0.08]';
  };

  return (
    <div className="space-y-5 md:space-y-6 pb-8 font-sans" id="milestones-module">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-[30px] font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50 leading-none">
              Milestones &amp; Kematangan Aset
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-white dark:bg-[#17171A] border border-black/[0.08] dark:border-white/[0.09] text-neutral-700 dark:text-neutral-200 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: theme.primaryColor }} />
              Skor {metrics.maturityScore.toFixed(2).replace('.', ',')} / 5,0
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.07] overflow-x-auto no-scrollbar max-w-full">
              {[
                { id: 'roadmap' as const, label: 'Roadmap & Gantt' },
                { id: 'matrix' as const, label: 'Matriks Tata Kelola' },
                { id: 'settings' as const, label: 'Skala & Bobot' }
              ].map(tab => {
                const active = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSubTab(tab.id)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'text-neutral-950'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="maturity-subtab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              Kerangka IAM 0–5 &amp; InJourney · Mode {config.weightMode === 'custom' ? 'Bobot Kustom' : 'Bobot Merata'}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white dark:bg-[#17171A] border border-black/[0.09] dark:border-white/[0.1] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1F1F24] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download size={13} />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white dark:bg-[#17171A] border border-black/[0.09] dark:border-white/[0.1] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1F1F24] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download size={13} />
            <span>JSON</span>
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white dark:bg-[#17171A] border border-black/[0.09] dark:border-white/[0.1] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1F1F24] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload size={13} />
                <span>Impor</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportJson}
              />
              <button
                type="button"
                onClick={() => openAddInitiative(phaseFilter === 'Semua' ? '2027' : phaseFilter)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Plus size={14} />
                <span>Tambah Inisiatif</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Inline Feedback Toast */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="px-4 py-2.5 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold inline-flex items-center gap-2 shadow-md"
          >
            <CheckCircle2 size={14} className="text-emerald-400 dark:text-emerald-600" />
            <span>{feedback}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* A. RINGKASAN SKOR, KPI & AUTO-INSIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 md:gap-4">
        {/* Left Obsidian Gauge Card */}
        <div className="lg:col-span-5 studio-card-dark p-6 relative overflow-hidden flex flex-col justify-between min-h-[320px]">
          <div className="absolute -right-8 -top-8 opacity-[0.27] pointer-events-none">
            <CulturalMotifIcon themeId={theme.id} size={180} color="#F5E6B8" />
          </div>

          <div className="relative z-10">
            <h2 className="text-sm font-display font-semibold text-white/95 tracking-tight">
              Skor Kematangan Saat Ini
            </h2>
            <p className="text-[11px] text-white/50 mt-0.5">
              Target transformasi: 2026 L1 → 2027 L2 → 2028 L3 → 2029 L4
            </p>
          </div>

          <div className="relative z-10 my-3">
            <MaturityRadialGauge score={metrics.maturityScore} accentColor={theme.primaryColor} />
          </div>

          {/* Phase mini progress pills */}
          <div className="relative z-10 pt-3.5 border-t border-white/10 grid grid-cols-3 gap-2 text-center">
            {(['2027', '2028', '2029'] as MaturityYearPhase[]).map((yr, idx) => {
              const p = metrics.phaseProgress[yr];
              const targetLabel = idx === 0 ? 'L2' : idx === 1 ? 'L3' : 'L4';
              return (
                <div key={yr} className="rounded-xl bg-white/[0.06] px-2.5 py-2">
                  <div className="text-[10px] font-mono text-white/55">
                    {yr} → {targetLabel}
                  </div>
                  <div className="text-sm font-mono font-bold text-white mt-0.5 tabular-nums">
                    {p.pct.toLocaleString('id-ID')}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right KPIs + Auto-Insight ("Satu Langkah Naik Kelas") */}
        <div className="lg:col-span-7 flex flex-col gap-3.5 md:gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: 'Total Inisiatif',
                value: String(metrics.totalInitiatives),
                sub: 'aktivitas strategis',
                icon: Target,
                accent: theme.primaryColor
              },
              {
                label: 'Selesai',
                value: String(metrics.doneCount),
                sub: 'status done',
                icon: CheckCircle2,
                accent: '#10B981'
              },
              {
                label: 'Berjalan',
                value: String(metrics.inProgressCount),
                sub: 'on progress',
                icon: Clock,
                accent: '#3B82F6'
              },
              {
                label: 'Rata-rata Progres',
                value: `${metrics.avgProgress.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`,
                sub: `${metrics.notStartedCount} belum mulai`,
                icon: ShieldCheck,
                accent: '#F59E0B'
              }
            ].map(card => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="studio-card p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                      {card.label}
                    </span>
                    <Icon size={14} style={{ color: card.accent }} className="shrink-0" />
                  </div>
                  <div className="text-[24px] leading-none font-display font-bold text-neutral-900 dark:text-white tabular-nums">
                    {card.value}
                  </div>
                  <span className="text-[10.5px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                    {card.sub}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Auto-Insight Card: Satu Langkah Naik Kelas */}
          <div className="studio-card p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Sparkles size={14} style={{ color: theme.primaryColor }} />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Auto-Insight · Satu Langkah Naik Kelas
                </span>
              </div>
              <h3 className="text-sm sm:text-[15px] font-display font-bold text-neutral-900 dark:text-white leading-snug">
                {metrics.insightHeadline}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {metrics.insightBody}
              </p>
            </div>

            {metrics.priorityRecommendations.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {metrics.priorityRecommendations.map((rec, idx) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => openEditInitiative(rec)}
                    className="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.045] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors text-left flex flex-col justify-between gap-2 cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono font-semibold text-neutral-500 dark:text-neutral-400">
                        Prioritas #{idx + 1} · {rec.phase}
                      </span>
                      <ArrowUpRight size={12} className="text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white" />
                    </div>
                    <p className="text-[11.5px] font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2 leading-snug">
                      {rec.title}
                    </p>
                    <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                      <span>Bobot {rec.weight}%</span>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-200">{rec.progress}%</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TAB CONTENT */}
      <AnimatePresence mode="wait">
        {/* ---------- TAB 1: ROADMAP & GANTT CHART ---------- */}
        {subTab === 'roadmap' && (
          <motion.div
            key="tab-roadmap"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="space-y-4"
          >
            {/* Filter Toolbar */}
            <div className="studio-card p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 flex-1">
                <div className="relative col-span-2 sm:col-span-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Cari inisiatif..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none border border-transparent focus:border-black/15 dark:focus:border-white/20"
                  />
                </div>

                <select
                  value={phaseFilter}
                  onChange={e => setPhaseFilter(e.target.value as any)}
                  className="px-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-xs font-medium text-neutral-700 dark:text-neutral-200 focus:outline-none"
                >
                  <option value="Semua">Semua Fase</option>
                  {PHASE_OPTIONS.map(p => (
                    <option key={p} value={p}>Fase {p}</option>
                  ))}
                </select>

                <select
                  value={focusFilter}
                  onChange={e => setFocusFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-xs font-medium text-neutral-700 dark:text-neutral-200 focus:outline-none"
                >
                  <option value="Semua">Semua Fokus</option>
                  {focusOptions.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>

                <select
                  value={picFilter}
                  onChange={e => setPicFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-xs font-medium text-neutral-700 dark:text-neutral-200 focus:outline-none"
                >
                  <option value="Semua">Semua PIC</option>
                  {picOptions.map(pic => (
                    <option key={pic} value={pic}>{pic}</option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className="px-3 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-xs font-medium text-neutral-700 dark:text-neutral-200 focus:outline-none col-span-2 sm:col-span-1"
                >
                  <option value="Semua">Semua Status</option>
                  <option value="Belum Mulai">Belum Mulai</option>
                  <option value="Berjalan">Berjalan</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.07] shrink-0 self-start xl:self-auto">
                <button
                  type="button"
                  onClick={() => setGanttMode('both')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    ganttMode === 'both' ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  <Table2 size={12} />
                  <span>Tabel + Gantt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGanttMode('gantt')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    ganttMode === 'gantt' ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  <GanttChartSquare size={12} />
                  <span>Gantt</span>
                </button>
              </div>
            </div>

            {/* Interactive Table + Quarterly Gantt Chart */}
            <div className="studio-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1160px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03] text-[10.5px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                      <th rowSpan={2} className="py-3 px-4 w-[310px] sticky left-0 bg-[#FBFBF9] dark:bg-[#19191C] z-10 border-r border-black/[0.06] dark:border-white/[0.07]">
                        Inisiatif Strategis ({filteredInitiatives.length})
                      </th>
                      {ganttMode === 'both' && (
                        <>
                          <th rowSpan={2} className="py-3 px-3 w-[125px]">PIC</th>
                          <th rowSpan={2} className="py-3 px-3 w-[118px]">Status</th>
                          <th rowSpan={2} className="py-3 px-3 w-[135px]">Progres</th>
                        </>
                      )}
                      {ganttYears.map(yr => (
                        <th
                          key={yr}
                          colSpan={4}
                          className="py-2 px-2 text-center border-l border-black/[0.06] dark:border-white/[0.07] font-mono"
                        >
                          {yr} {yr === '2027' ? '(L2)' : yr === '2028' ? '(L3)' : yr === '2029' ? '(L4)' : '(L5)'}
                        </th>
                      ))}
                      {isAdmin && (
                        <th rowSpan={2} className="py-3 px-3 text-center w-[76px] border-l border-black/[0.06] dark:border-white/[0.07]">
                          Aksi
                        </th>
                      )}
                    </tr>
                    <tr className="border-b border-black/[0.07] dark:border-white/[0.08] bg-black/[0.015] dark:bg-white/[0.02] text-[9.5px] font-mono text-neutral-400">
                      {ganttYears.map(yr =>
                        QUARTER_OPTIONS.map(q => (
                          <th
                            key={`${yr}-${q}`}
                            className={`py-1.5 text-center w-[42px] ${
                              q === 'Q1' ? 'border-l border-black/[0.06] dark:border-white/[0.07]' : ''
                            }`}
                          >
                            {q}
                          </th>
                        ))
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06] text-xs">
                    {filteredInitiatives.length === 0 ? (
                      <tr>
                        <td colSpan={ganttYears.length * 4 + 5} className="py-12 text-center text-neutral-400">
                          Tidak ada inisiatif yang sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      filteredInitiatives.map(item => {
                        const sIdx = QUARTER_INDEX[item.startQuarter];
                        const eIdx = Math.max(sIdx, QUARTER_INDEX[item.endQuarter]);
                        const spanColor =
                          item.status === 'Selesai'
                            ? '#10B981'
                            : item.status === 'Berjalan'
                            ? theme.primaryColor
                            : '#9CA3AF';

                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-black/[0.018] dark:hover:bg-white/[0.025] transition-colors group"
                          >
                            {/* Sticky Initiative Title */}
                            <td className="py-3 px-4 sticky left-0 bg-white dark:bg-[#151517] group-hover:bg-[#FAFAFA] dark:group-hover:bg-[#19191D] z-10 border-r border-black/[0.06] dark:border-white/[0.07]">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-[10px] font-mono font-semibold text-neutral-400">
                                  {item.phase}
                                </span>
                                <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                                  · {item.focus}
                                </span>
                                {config.weightMode === 'custom' && (
                                  <span className="text-[9.5px] font-mono text-neutral-400 ml-auto tabular-nums">
                                    bobot {item.weight}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => openEditInitiative(item)}
                                className="text-left font-semibold text-neutral-900 dark:text-neutral-100 leading-snug hover:underline cursor-pointer"
                              >
                                {item.title}
                              </button>
                            </td>

                            {ganttMode === 'both' && (
                              <>
                                <td className="py-3 px-3 text-[11px] text-neutral-600 dark:text-neutral-300">
                                  {item.pic}
                                </td>

                                <td className="py-3 px-3">
                                  {isAdmin ? (
                                    <select
                                      value={item.status}
                                      onChange={e => handleQuickStatusChange(item, e.target.value as MaturityStatus)}
                                      className={`text-[10.5px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${statusPillStyle(item.status)}`}
                                    >
                                      <option value="Belum Mulai">Belum Mulai</option>
                                      <option value="Berjalan">Berjalan</option>
                                      <option value="Selesai">Selesai</option>
                                    </select>
                                  ) : (
                                    <span className={`inline-flex text-[10.5px] font-semibold px-2.5 py-1 rounded-full border ${statusPillStyle(item.status)}`}>
                                      {item.status}
                                    </span>
                                  )}
                                </td>

                                <td className="py-3 px-3">
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="range"
                                      min={0}
                                      max={100}
                                      step={5}
                                      disabled={!isAdmin}
                                      value={item.progress}
                                      onChange={e => handleQuickProgressChange(item, Number(e.target.value))}
                                      className="w-16 accent-neutral-900 dark:accent-white cursor-pointer disabled:opacity-50"
                                      title="Geser progres inisiatif"
                                    />
                                    <span className="text-[11px] font-mono font-semibold text-neutral-800 dark:text-neutral-200 w-8 text-right tabular-nums">
                                      {item.progress}%
                                    </span>
                                  </div>
                                </td>
                              </>
                            )}

                            {/* Gantt Q1-Q4 cells */}
                            {ganttYears.map(yr =>
                              QUARTER_OPTIONS.map((q, qIdx) => {
                                const inRange = item.phase === yr && qIdx >= sIdx && qIdx <= eIdx;
                                const isStart = inRange && qIdx === sIdx;
                                const isEnd = inRange && qIdx === eIdx;
                                return (
                                  <td
                                    key={`${item.id}-${yr}-${q}`}
                                    className={`py-3 px-0.5 ${
                                      q === 'Q1' ? 'border-l border-black/[0.06] dark:border-white/[0.07]' : ''
                                    }`}
                                  >
                                    {inRange && (
                                      <div
                                        onClick={() => isAdmin && openEditInitiative(item)}
                                        className={`h-5 relative overflow-hidden cursor-pointer ${
                                          isStart ? 'rounded-l-full ml-0.5' : ''
                                        } ${isEnd ? 'rounded-r-full mr-0.5' : ''}`}
                                        style={{ backgroundColor: `${spanColor}24` }}
                                        title={`${item.title} (${item.phase} ${item.startQuarter}–${item.endQuarter}) · ${item.progress}%`}
                                      >
                                        <div
                                          className="h-full transition-all duration-300"
                                          style={{
                                            width: `${item.progress}%`,
                                            backgroundColor: spanColor
                                          }}
                                        />
                                        {isStart && item.progress > 0 && (
                                          <span className="absolute inset-0 flex items-center pl-1.5 text-[9px] font-mono font-bold text-white mix-blend-difference tabular-nums">
                                            {item.progress}%
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                );
                              })
                            )}

                            {isAdmin && (
                              <td className="py-3 px-2 border-l border-black/[0.06] dark:border-white/[0.07]">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditInitiative(item)}
                                    className="p-1.5 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                    title="Edit Inisiatif"
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteInitiative(item.id)}
                                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-neutral-400 hover:text-rose-600 cursor-pointer"
                                    title="Hapus Inisiatif"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* ---------- TAB 2: MATRIKS DIMENSI TATA KELOLA (EDITABLE) ---------- */}
        {subTab === 'matrix' && (
          <motion.div
            key="tab-matrix"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold text-neutral-900 dark:text-white">
                  Matriks Dimensi Tata Kelola Aset
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Perbandingan target kematangan lintas tahun (tanpa ruang lingkup Maintenance — ranah Technical &amp; Facility).
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAddDimension}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 cursor-pointer self-start sm:self-auto"
                >
                  <Plus size={14} />
                  <span>Tambah Dimensi</span>
                </button>
              )}
            </div>

            <div className="studio-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03] text-[10.5px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                      <th className="py-3.5 px-5 w-[200px]">Dimensi</th>
                      <th className="py-3.5 px-4">Akhir 2026 (Baseline)</th>
                      <th className="py-3.5 px-4">2027 (Level 2)</th>
                      <th className="py-3.5 px-4">2028 (Level 3)</th>
                      <th className="py-3.5 px-4">2029 (Level 4)</th>
                      {isAdmin && <th className="py-3.5 px-3 text-center w-[80px]">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07] text-xs">
                    {config.dimensions.map(dim => (
                      <tr
                        key={dim.id}
                        className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-4 px-5 font-semibold text-neutral-900 dark:text-white align-top">
                          {dim.dimension}
                        </td>
                        <td className="py-4 px-4 text-neutral-500 dark:text-neutral-400 align-top leading-relaxed">
                          {dim.target2026}
                        </td>
                        <td className="py-4 px-4 text-neutral-800 dark:text-neutral-200 align-top leading-relaxed">
                          {dim.target2027}
                        </td>
                        <td className="py-4 px-4 text-neutral-800 dark:text-neutral-200 align-top leading-relaxed">
                          {dim.target2028}
                        </td>
                        <td className="py-4 px-4 text-neutral-900 dark:text-white font-medium align-top leading-relaxed">
                          {dim.target2029}
                        </td>
                        {isAdmin && (
                          <td className="py-4 px-3 align-top">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditDimension(dim)}
                                className="p-1.5 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                                title="Edit Dimensi"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDimension(dim.id)}
                                className="p-1.5 rounded-lg hover:bg-rose-500/10 text-neutral-400 hover:text-rose-600 cursor-pointer"
                                title="Hapus Dimensi"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* ---------- TAB 3: SKALA IAM 0-5 & PENGATURAN BOBOT ---------- */}
        {subTab === 'settings' && (
          <motion.div
            key="tab-settings"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="space-y-5"
          >
            {/* Reference Scale 0-5 */}
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-display font-bold text-neutral-900 dark:text-white">
                  Skala Kematangan Manajemen Aset (IAM &amp; InJourney 0–5)
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Posisi aktif saat ini ditandai secara otomatis berdasarkan perhitungan real-time seluruh inisiatif roadmap.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {IAM_MATURITY_SCALE.map(lvl => {
                  const isCurrent = metrics.currentLevel.level === lvl.level;
                  return (
                    <div
                      key={lvl.level}
                      className={`${
                        isCurrent ? 'studio-card-dark' : 'studio-card'
                      } p-5 flex flex-col justify-between gap-2.5`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-mono font-bold ${
                            isCurrent ? 'text-emerald-300' : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          Tingkat {lvl.level} ({lvl.range})
                        </span>
                        {lvl.targetYear && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              isCurrent
                                ? 'bg-white/15 text-white'
                                : 'bg-black/[0.05] dark:bg-white/[0.08] text-neutral-600 dark:text-neutral-300'
                            }`}
                          >
                            {isCurrent ? 'Posisi Saat Ini' : lvl.targetYear}
                          </span>
                        )}
                      </div>
                      <h3
                        className={`text-base font-display font-bold ${
                          isCurrent ? 'text-white' : 'text-neutral-900 dark:text-white'
                        }`}
                      >
                        {lvl.label}
                      </h3>
                      <p
                        className={`text-xs leading-relaxed ${
                          isCurrent ? 'text-white/75' : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {lvl.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Weighting Mode & Phase Weights */}
            <div className="studio-card p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal size={16} style={{ color: theme.primaryColor }} />
                  <div>
                    <h3 className="text-sm font-display font-bold text-neutral-900 dark:text-white">
                      Pengaturan Bobot Perhitungan Skor
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Pilih pembobotan merata otomatis atau bobot kustom per fase &amp; inisiatif.
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <div className="inline-flex items-center p-1 rounded-full bg-black/[0.05] dark:bg-white/[0.07]">
                    {[
                      { id: 'auto' as const, label: 'Otomatis (Merata)' },
                      { id: 'custom' as const, label: 'Bobot Kustom' }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => persist({ ...config, weightMode: opt.id }, `Mode bobot: ${opt.label}`)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                          config.weightMode === opt.id
                            ? 'bg-white text-neutral-950 shadow-xs'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {config.weightMode === 'custom' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
                  {PHASE_OPTIONS.map(yr => (
                    <label key={yr} className="space-y-1.5 block">
                      <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
                        Bobot Fase {yr}
                      </span>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        max={5}
                        disabled={!isAdmin}
                        value={config.phaseWeights[yr] ?? 1}
                        onChange={e => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          persist({
                            ...config,
                            phaseWeights: { ...config.phaseWeights, [yr]: val }
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] text-xs font-mono font-semibold text-neutral-900 dark:text-white focus:outline-none border border-black/[0.08] dark:border-white/[0.1]"
                      />
                    </label>
                  ))}
                </div>
              )}

              {isAdmin && (
                <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[11px] text-neutral-400">
                    {config.updatedAt
                      ? `Terakhir disimpan: ${new Date(config.updatedAt).toLocaleString('id-ID')}`
                      : 'Menggunakan data default 22 inisiatif strategis 2027–2029'}
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:opacity-90 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Reset ke Data Default</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: ADD / EDIT INITIATIVE */}
      <AnimatePresence>
        {isInitiativeModalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              className="studio-card w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-5 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between">
                <h3 className="text-base font-display font-bold text-neutral-900 dark:text-white">
                  {editingInitiative ? 'Edit Inisiatif Roadmap' : 'Tambah Inisiatif Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsInitiativeModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-neutral-500 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveInitiative} className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                    Nama Inisiatif / Aktivitas *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!isAdmin}
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="Contoh: Finalisasi & pengesahan 14 SOP Inti..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Fase / Tahun</label>
                    <select
                      disabled={!isAdmin}
                      value={formPhase}
                      onChange={e => setFormPhase(e.target.value as MaturityYearPhase)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                    >
                      {PHASE_OPTIONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Fokus Utama</label>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={formFocus}
                      onChange={e => setFormFocus(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">PIC</label>
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={formPic}
                      onChange={e => setFormPic(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Status</label>
                    <select
                      disabled={!isAdmin}
                      value={formStatus}
                      onChange={e => {
                        const s = e.target.value as MaturityStatus;
                        setFormStatus(s);
                        if (s === 'Selesai') setFormProgress(100);
                        else if (s === 'Belum Mulai') setFormProgress(0);
                        else if (formProgress === 0 || formProgress === 100) setFormProgress(25);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                    >
                      <option value="Belum Mulai">Belum Mulai</option>
                      <option value="Berjalan">Berjalan</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Mulai</label>
                    <select
                      disabled={!isAdmin}
                      value={formStartQ}
                      onChange={e => setFormStartQ(e.target.value as MaturityQuarter)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                    >
                      {QUARTER_OPTIONS.map(q => (
                        <option key={q} value={q}>{q}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Selesai</label>
                    <select
                      disabled={!isAdmin}
                      value={formEndQ}
                      onChange={e => setFormEndQ(e.target.value as MaturityQuarter)}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                    >
                      {QUARTER_OPTIONS.map(q => (
                        <option key={q} value={q}>{q}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Bobot (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!isAdmin}
                      value={formWeight}
                      onChange={e => setFormWeight(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-neutral-500">Progres Penyelesaian</label>
                    <span className="font-mono font-bold text-neutral-900 dark:text-white tabular-nums">
                      {formProgress}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      disabled={!isAdmin}
                      value={formProgress}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setFormProgress(val);
                        setFormStatus(val >= 100 ? 'Selesai' : val > 0 ? 'Berjalan' : 'Belum Mulai');
                      }}
                      className="flex-1 accent-neutral-900 dark:accent-white cursor-pointer"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!isAdmin}
                      value={formProgress}
                      onChange={e => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setFormProgress(val);
                        setFormStatus(val >= 100 ? 'Selesai' : val > 0 ? 'Berjalan' : 'Belum Mulai');
                      }}
                      className="w-16 px-2.5 py-1.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] font-mono text-center text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Catatan (Opsional)</label>
                  <textarea
                    rows={2}
                    disabled={!isAdmin}
                    value={formNotes}
                    onChange={e => setFormNotes(e.target.value)}
                    placeholder="Keterangan progres, kendala, atau tautan referensi..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsInitiativeModalOpen(false)}
                    className="px-4 py-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 font-semibold cursor-pointer"
                  >
                    {isAdmin ? 'Batal' : 'Tutup'}
                  </button>
                  {isAdmin && (
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold cursor-pointer hover:opacity-90"
                    >
                      {editingInitiative ? 'Simpan Perubahan' : 'Tambahkan'}
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: ADD / EDIT GOVERNANCE DIMENSION */}
      <AnimatePresence>
        {isDimensionModalOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              className="studio-card w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-5 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between">
                <h3 className="text-base font-display font-bold text-neutral-900 dark:text-white">
                  {editingDimension ? 'Edit Dimensi Tata Kelola' : 'Tambah Dimensi Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsDimensionModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-neutral-500 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveDimension} className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">Nama Dimensi *</label>
                  <input
                    type="text"
                    required
                    value={dimName}
                    onChange={e => setDimName(e.target.value)}
                    placeholder="Contoh: SOP & Pembagian Peran"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                  />
                </div>
                {[
                  { label: 'Target Akhir 2026 (Baseline)', val: dim2026, set: setDim2026 },
                  { label: 'Target 2027 (Level 2)', val: dim2027, set: setDim2027 },
                  { label: 'Target 2028 (Level 3)', val: dim2028, set: setDim2028 },
                  { label: 'Target 2029 (Level 4)', val: dim2029, set: setDim2029 }
                ].map(field => (
                  <div key={field.label}>
                    <label className="block text-[11px] font-semibold text-neutral-500 mb-1">{field.label}</label>
                    <textarea
                      rows={2}
                      value={field.val}
                      onChange={e => field.set(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-neutral-900 dark:text-white focus:outline-none"
                    />
                  </div>
                ))}

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDimensionModalOpen(false)}
                    className="px-4 py-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-200 font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold cursor-pointer hover:opacity-90"
                  >
                    Simpan Dimensi
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
