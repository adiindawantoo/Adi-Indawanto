import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  FileSpreadsheet,
  Settings,
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  Coins,
  MapPin,
  CalendarDays,
  ArrowUpDown,
  Paperclip,
  Upload,
  Loader2,
  ExternalLink,
  AlertCircle,
  Wrench,
  Printer,
  Download,
  History,
  ArrowRight,
  FileText,
  Calculator,
  Building2,
  CheckCircle2,
  X,
  FileCheck,
  Camera,
  QrCode,
  Sparkles,
  RefreshCw,
  FileCode2,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Clock,
  Columns3,
  RotateCcw,
  Filter
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { db, getCachedDriveToken, requestGoogleDriveAccess } from '../lib/firebase';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { FixedAsset, AppTheme, ConfiguredLocation, ConfiguredCategory, getLocationRoomDetails, DEFAULT_ASSET_LOCATIONS, DEFAULT_ASSET_CATEGORIES, TmiiRegionName, AssetMaintenance, AssetTransfer } from '../types';
import { exportToExcel } from '../lib/excel';
import ImportDataPanel from './ImportDataPanel';
import LocationAutoComplete from './LocationAutoComplete';
import TmiiLogo from './TmiiLogo';
import QRScannerModal from './QRScannerModal';
import AssetDepreciationScheduleModal from './AssetDepreciationScheduleModal';
import BatchAssetCodeGeneratorModal from './BatchAssetCodeGeneratorModal';
import { 
  TAX_DEPRECIATION_GROUPS, 
  parseUsefulLife, 
  formatRupiah, 
  calculateAssetDepreciationForMonth 
} from '../lib/depreciation';
import { 
  generateNextAssetCode, 
  parseAssetCode, 
  ASSET_OWNERSHIP_RULES, 
  ASSET_CATEGORY_RULES 
} from '../lib/assetCodeGenerator';
import {
  PER51_PORTFOLIO_STATUSES,
  PER51_ASSET_CLASSES,
  PER51_OWNERSHIP_GROUPS,
  PER51_TAGGING_OPTIONS,
  PER51_DISPOSAL_STAGES,
  Per51PortfolioCode,
  Per51AssetClass,
  Per51DisposalStage,
  getPortfolioMeta,
  getAssetPortfolioStatus,
  getAssetClassPer51,
  getOwnershipGroup,
  isZombieAsset,
  isAssetTagged,
  getAssetDisposalStage,
  getAssetBookValue,
  getAssetAcquisitionYear,
  formatCompactRupiah
} from '../lib/per51';

const VISIBLE_COLS_STORAGE_KEY = 'tmii_fixed_assets_visible_cols_v1';

interface TableColumnDef {
  key: string;
  label: string;
  defaultVisible: boolean;
  locked?: boolean;
}

const ALL_TABLE_COLUMNS: TableColumnDef[] = [
  { key: 'code', label: 'Kode Aset', defaultVisible: true, locked: true },
  { key: 'name', label: 'Nama Barang', defaultVisible: true, locked: true },
  { key: 'portfolioStatus', label: 'Status Portofolio (PER-51)', defaultVisible: true },
  { key: 'assetClassPer51', label: 'Kelas Aset (PER-51)', defaultVisible: true },
  { key: 'ownership', label: 'Kepemilikan', defaultVisible: true },
  { key: 'location', label: 'Lokasi & Ruangan', defaultVisible: true },
  { key: 'picUser', label: 'PIC / User', defaultVisible: true },
  { key: 'acquisitionCost', label: 'Nilai Perolehan', defaultVisible: true },
  { key: 'bookValue', label: 'Nilai Buku (NBV)', defaultVisible: true },
  { key: 'condition', label: 'Kondisi', defaultVisible: true },
  { key: 'tagging', label: 'Status Tagging', defaultVisible: true },
  { key: 'status', label: 'Status Operasional', defaultVisible: true },
  { key: 'brand', label: 'Merk dan Tipe', defaultVisible: false },
  { key: 'area', label: 'Area / Wilayah', defaultVisible: false },
  { key: 'category', label: 'Kategori', defaultVisible: false },
  { key: 'type', label: 'Jenis', defaultVisible: false },
  { key: 'acquisitionDate', label: 'Tanggal Perolehan', defaultVisible: false },
  { key: 'usefulLife', label: 'Masa Manfaat', defaultVisible: false },
  { key: 'classification', label: 'Aset / LVA', defaultVisible: false },
  { key: 'disposalStage', label: 'Tahap Disposal', defaultVisible: false },
  { key: 'photoUrl', label: 'Foto & Lampiran', defaultVisible: false },
  { key: 'registrationLog', label: 'Log Registrasi', defaultVisible: false }
];

const DEFAULT_VISIBLE_COL_KEYS = ALL_TABLE_COLUMNS.filter(c => c.defaultVisible).map(c => c.key);

interface FixedAssetsProps {
  assets: FixedAsset[];
  onAddAsset: (asset: Omit<FixedAsset, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateAsset: (id: string, asset: Partial<FixedAsset>) => Promise<void>;
  onDeleteAsset: (id: string) => Promise<void>;
  configuredLocations?: ConfiguredLocation[];
  configuredCategories?: ConfiguredCategory[];
  isAdmin?: boolean;
  googleAccessToken: string | null;
  theme: AppTheme;
  onNavigateToDepreciation?: () => void;
}

export default function FixedAssets({
  assets,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  configuredLocations = [],
  configuredCategories = [],
  isAdmin = true,
  googleAccessToken,
  theme,
  onNavigateToDepreciation
}: FixedAssetsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [isBatchCodeModalOpen, setIsBatchCodeModalOpen] = useState(false);
  const [conditionFilter, setConditionFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [locationFilter, setLocationFilter] = useState('Semua');
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isManualLocationInput, setIsManualLocationInput] = useState(false);

  // PER-51 Per-Column Filters
  const [showColumnFilters, setShowColumnFilters] = useState(false);
  const [colFilterCode, setColFilterCode] = useState('');
  const [colFilterName, setColFilterName] = useState('');
  const [colFilterPortfolio, setColFilterPortfolio] = useState('Semua');
  const [colFilterAssetClass, setColFilterAssetClass] = useState('Semua');
  const [colFilterOwnership, setColFilterOwnership] = useState('Semua');
  const [colFilterLocation, setColFilterLocation] = useState('');
  const [colFilterPic, setColFilterPic] = useState('');
  const [colFilterTagging, setColFilterTagging] = useState('Semua');
  const [colFilterYear, setColFilterYear] = useState('Semua');

  // Column Visibility Picker (persisted in localStorage)
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const [showExportCsvMenu, setShowExportCsvMenu] = useState(false);
  const colPickerRef = React.useRef<HTMLDivElement>(null);
  const exportCsvRef = React.useRef<HTMLDivElement>(null);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(VISIBLE_COLS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const ensured = new Set<string>(parsed);
          ensured.add('code');
          ensured.add('name');
          return Array.from(ensured);
        }
      }
    } catch {
      // ignore storage error
    }
    return DEFAULT_VISIBLE_COL_KEYS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(VISIBLE_COLS_STORAGE_KEY, JSON.stringify(visibleColumns));
    } catch {
      // ignore storage error
    }
  }, [visibleColumns]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (colPickerRef.current && !colPickerRef.current.contains(e.target as Node)) {
        setShowColumnPicker(false);
      }
      if (exportCsvRef.current && !exportCsvRef.current.contains(e.target as Node)) {
        setShowExportCsvMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleColumnVisibility = (key: string) => {
    const colDef = ALL_TABLE_COLUMNS.find(c => c.key === key);
    if (colDef?.locked) return;
    setVisibleColumns(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const activeColSet = React.useMemo(() => new Set(visibleColumns), [visibleColumns]);
  const orderedVisibleColumns = React.useMemo(
    () => ALL_TABLE_COLUMNS.filter(c => activeColSet.has(c.key)),
    [activeColSet]
  );

  // Active locations list from settings database or fallback
  const activeLocationsList = React.useMemo(() => {
    if (configuredLocations && configuredLocations.length > 0) {
      return configuredLocations;
    }
    return DEFAULT_ASSET_LOCATIONS.map((loc, idx) => ({
      id: `default-${idx}`,
      name: loc.name,
      region: loc.region,
      description: loc.description,
      rooms: loc.rooms || [],
      roomDetails: loc.roomDetails || [],
      createdAt: ''
    }));
  }, [configuredLocations]);

  const regionsList: TmiiRegionName[] = ['Wilayah Utara', 'Wilayah Selatan', 'Wilayah Barat', 'Wilayah Timur', 'Wilayah Pusat'];

  // Active categories list from settings database or fallback
  const activeCategoriesList = React.useMemo(() => {
    if (configuredCategories && configuredCategories.length > 0) {
      return configuredCategories;
    }
    return DEFAULT_ASSET_CATEGORIES.map((cat, idx) => ({
      id: `default-${idx}`,
      category: cat.category,
      types: cat.types
    }));
  }, [configuredCategories]);

  // Sorting & Pagination States
  const [sortColumn, setSortColumn] = useState<string>('code');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Resizable column widths (state in pixels)
  const [colWidths, setColWidths] = useState<Record<string, number>>({
    code: 148,
    name: 210,
    portfolioStatus: 138,
    assetClassPer51: 168,
    classification: 100,
    brand: 130,
    ownership: 148,
    area: 120,
    location: 165,
    picUser: 130,
    category: 130,
    type: 130,
    acquisitionDate: 120,
    acquisitionCost: 140,
    bookValue: 140,
    usefulLife: 105,
    condition: 115,
    tagging: 125,
    disposalStage: 155,
    status: 110,
    photoUrl: 110,
    registrationLog: 150
  });

  const startResize = (e: React.MouseEvent, colKey: string) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = colWidths[colKey] || 120;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      setColWidths(prev => ({
        ...prev,
        [colKey]: Math.max(50, startWidth + deltaX)
      }));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<FixedAsset | null>(null);
  
  const [formCode, setFormCode] = useState('');
  const [isAutoGenerateCode, setIsAutoGenerateCode] = useState(true);
  const [isCustomOwnership, setIsCustomOwnership] = useState(false);
  const [showCodeRulesBreakdown, setShowCodeRulesBreakdown] = useState(false);
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formOwnership, setFormOwnership] = useState('');
  const [formArea, setFormArea] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formRoom, setFormRoom] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formType, setFormType] = useState('');
  const [formClassification, setFormClassification] = useState('Aset');
  const [formAcquisitionDate, setFormAcquisitionDate] = useState('');
  const [formAcquisitionCost, setFormAcquisitionCost] = useState<number>(0);
  const [formUsefulLife, setFormUsefulLife] = useState('');
  const [formSalvageValue, setFormSalvageValue] = useState<number>(0);
  const [formDepreciationMethod, setFormDepreciationMethod] = useState<'Garis Lurus' | 'Saldo Menurun' | 'Tidak Disusutkan'>('Garis Lurus');
  const [formTaxGroup, setFormTaxGroup] = useState<string>('');
  const [scheduleModalAsset, setScheduleModalAsset] = useState<FixedAsset | null>(null);
  const [formCondition, setFormCondition] = useState<FixedAsset['condition']>('Baik');
  const [formStatus, setFormStatus] = useState<FixedAsset['status']>('Aktif');
  const [formPhotoUrl, setFormPhotoUrl] = useState('');
  const [formLastMaintenance, setFormLastMaintenance] = useState('');
  const [formNextMaintenance, setFormNextMaintenance] = useState('');
  const [formNotes, setFormNotes] = useState('');
  // PER-51 mandatory & governance form fields
  const [formPortfolioStatus, setFormPortfolioStatus] = useState<Per51PortfolioCode | ''>('');
  const [formAssetClassPer51, setFormAssetClassPer51] = useState<Per51AssetClass | ''>('');
  const [formDisposalStage, setFormDisposalStage] = useState<Per51DisposalStage | ''>('');
  const [formIdleSince, setFormIdleSince] = useState('');
  const [formPicUser, setFormPicUser] = useState('');
  const [formIsTagged, setFormIsTagged] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  
  const [driveFile, setDriveFile] = useState<{ id: string; name: string; url: string } | null>(null);
  const [manualDriveUrl, setManualDriveUrl] = useState('');
  const [manualDriveName, setManualDriveName] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Auto-calculated parsed code info for real-time validation badge
  const parsedCurrentFormCode = React.useMemo(() => {
    return parseAssetCode(formCode);
  }, [formCode]);

  // Matched location config (for showing available Detail Ruangan quick-picks)
  const matchedFormLocation = React.useMemo(() => {
    const clean = formLocation.trim().toLowerCase();
    if (!clean) return undefined;
    return activeLocationsList.find(l => l.name.toLowerCase() === clean);
  }, [formLocation, activeLocationsList]);

  const matchedFormRooms = React.useMemo(() => {
    return getLocationRoomDetails(matchedFormLocation);
  }, [matchedFormLocation]);

  // Compute next code automatically when auto-generate is active
  const handleTriggerAutoGenerate = React.useCallback(() => {
    const nextGen = generateNextAssetCode({
      ownership: formOwnership || 'Barang Milik Negara',
      areaOrRegion: formArea || 'Wilayah Pusat',
      locationNameOrCategory: formLocation || '01',
      category: formCategory || 'INF',
      type: formType || '',
      acquisitionYearOrDate: formAcquisitionDate || new Date().toISOString().split('T')[0]
    }, assets, configuredLocations, configuredCategories);
    setFormCode(nextGen.fullCode);
    return nextGen;
  }, [formOwnership, formArea, formLocation, formCategory, formType, formAcquisitionDate, assets, configuredLocations, configuredCategories]);

  // Synchronize generated code when dependencies change during add modal
  useEffect(() => {
    if (isModalOpen && !editingAsset && isAutoGenerateCode) {
      handleTriggerAutoGenerate();
    }
  }, [isModalOpen, editingAsset, isAutoGenerateCode, formOwnership, formArea, formLocation, formCategory, formType, formAcquisitionDate, handleTriggerAutoGenerate]);

  // Real-time Maintenance & Mutation Logs for Asset Detail & Summary Print
  const [maintenances, setMaintenances] = useState<AssetMaintenance[]>([]);
  const [transfers, setTransfers] = useState<AssetTransfer[]>([]);
  const [summaryAssetToPrint, setSummaryAssetToPrint] = useState<FixedAsset | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Subscribe to Firestore asset_maintenance & fixed_asset_transfers
  useEffect(() => {
    const qMaint = query(collection(db, 'asset_maintenance'));
    const unsubMaint = onSnapshot(qMaint, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as AssetMaintenance[];
      setMaintenances(docs);
    }, (err) => console.error('Error fetching maintenance:', err));

    const qTrans = query(collection(db, 'fixed_asset_transfers'));
    const unsubTrans = onSnapshot(qTrans, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() })) as AssetTransfer[];
      setTransfers(docs);
    }, (err) => console.error('Error fetching transfers:', err));

    return () => {
      unsubMaint();
      unsubTrans();
    };
  }, []);

  // Summary Maintenance Map by Asset ID or Asset Code
  const maintenanceSummaryMap = React.useMemo(() => {
    const map: Record<string, { totalCost: number; count: number; items: AssetMaintenance[] }> = {};
    maintenances.forEach(m => {
      const key = m.assetId || m.assetCode;
      if (!key) return;
      if (!map[key]) {
        map[key] = { totalCost: 0, count: 0, items: [] };
      }
      map[key].totalCost += (Number(m.cost) || 0);
      map[key].count += 1;
      map[key].items.push(m);
    });
    return map;
  }, [maintenances]);

  // Summary Mutation/Transfer Map by Asset ID or Asset Code
  const mutationSummaryMap = React.useMemo(() => {
    const map: Record<string, AssetTransfer[]> = {};
    transfers.forEach(t => {
      const key = t.assetId || t.assetCode;
      if (!key) return;
      if (!map[key]) {
        map[key] = [];
      }
      map[key].push(t);
    });
    return map;
  }, [transfers]);

  // Reset page when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    conditionFilter,
    statusFilter,
    locationFilter,
    colFilterCode,
    colFilterName,
    colFilterPortfolio,
    colFilterAssetClass,
    colFilterOwnership,
    colFilterLocation,
    colFilterPic,
    colFilterTagging,
    colFilterYear,
    sortColumn,
    sortDirection
  ]);

  const hasActiveFilter =
    searchTerm.trim() !== '' ||
    conditionFilter !== 'Semua' ||
    statusFilter !== 'Semua' ||
    locationFilter !== 'Semua' ||
    colFilterCode.trim() !== '' ||
    colFilterName.trim() !== '' ||
    colFilterPortfolio !== 'Semua' ||
    colFilterAssetClass !== 'Semua' ||
    colFilterOwnership !== 'Semua' ||
    colFilterLocation.trim() !== '' ||
    colFilterPic.trim() !== '' ||
    colFilterTagging !== 'Semua' ||
    colFilterYear !== 'Semua';

  const handleResetAllFilters = () => {
    setSearchTerm('');
    setConditionFilter('Semua');
    setStatusFilter('Semua');
    setLocationFilter('Semua');
    setColFilterCode('');
    setColFilterName('');
    setColFilterPortfolio('Semua');
    setColFilterAssetClass('Semua');
    setColFilterOwnership('Semua');
    setColFilterLocation('');
    setColFilterPic('');
    setColFilterTagging('Semua');
    setColFilterYear('Semua');
  };

  const resetForm = () => {
    setEditingAsset(null);
    setFormCode('');
    setFormName('');
    setFormBrand('');
    setFormOwnership('');
    setFormArea('');
    setFormLocation('');
    setFormRoom('');
    setFormCategory('');
    setFormType('');
    setFormClassification('Aset');
    setFormAcquisitionDate('');
    setFormAcquisitionCost(0);
    setFormUsefulLife('');
    setFormSalvageValue(0);
    setFormDepreciationMethod('Garis Lurus');
    setFormTaxGroup('');
    setFormCondition('Baik');
    setFormStatus('Aktif');
    setFormPhotoUrl('');
    setFormLastMaintenance('');
    setFormNextMaintenance('');
    setFormNotes('');
    setFormPortfolioStatus('C');
    setFormAssetClassPer51('Mesin & Peralatan');
    setFormDisposalStage('');
    setFormIdleSince('');
    setFormPicUser('');
    setFormIsTagged(false);
    setFormError(null);
    setDriveFile(null);
    setManualDriveUrl('');
    setManualDriveName('');
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsAutoGenerateCode(true);
    setIsCustomOwnership(false);
    setShowCodeRulesBreakdown(false);

    const initialOwnership = 'Barang Milik Negara';
    const initialCategory = activeCategoriesList[0]?.category || 'Infrastruktur & Landskap';
    const initialType = activeCategoriesList[0]?.types[0] || 'Tiang Lampu & Penerangan';
    const initialDate = new Date().toISOString().split('T')[0];
    const initialLoc = activeLocationsList[0]?.name || 'Area Puri';
    const initialArea = activeLocationsList[0]?.region || 'Wilayah Barat';

    setFormOwnership(initialOwnership);
    setFormCategory(initialCategory);
    setFormType(initialType);
    setFormAcquisitionDate(initialDate);
    setFormLocation(initialLoc);
    setFormRoom('');
    setFormArea(initialArea);
    setFormUsefulLife('5 Tahun');
    setFormTaxGroup('kelompok_1');
    setFormDepreciationMethod('Garis Lurus');
    setFormSalvageValue(0);

    const generated = generateNextAssetCode({
      ownership: initialOwnership,
      areaOrRegion: initialArea,
      locationNameOrCategory: initialLoc,
      category: initialCategory,
      type: initialType,
      acquisitionYearOrDate: initialDate
    }, assets, configuredLocations, configuredCategories);

    setFormCode(generated.fullCode);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (asset: FixedAsset) => {
    setEditingAsset(asset);
    setIsAutoGenerateCode(false);
    setShowCodeRulesBreakdown(false);
    // Check if ownership is standard or custom
    const standardOwnerships = ASSET_OWNERSHIP_RULES.map(o => o.name);
    setIsCustomOwnership(!standardOwnerships.includes(asset.ownership || ''));
    setFormCode(asset.code);
    setFormName(asset.name);
    setFormBrand(asset.brand || '');
    setFormOwnership(asset.ownership || '');
    setFormArea(asset.area || '');
    setFormLocation(asset.location || '');
    setFormRoom(asset.room || '');
    setFormCategory(asset.category || '');
    setFormType(asset.type || '');
    setFormClassification(asset.classification || 'Aset');
    setFormAcquisitionDate(asset.acquisitionDate || '');
    setFormAcquisitionCost(asset.acquisitionCost || 0);

    const isNonDepr = 
      asset.depreciationMethod === 'Tidak Disusutkan' || 
      asset.usefulLifeGroup === 'tanah_non_depresiasi' ||
      asset.usefulLife?.toLowerCase().includes('tidak disusutkan');

    setFormDepreciationMethod(isNonDepr ? 'Tidak Disusutkan' : (asset.depreciationMethod || 'Garis Lurus'));
    setFormTaxGroup(isNonDepr ? 'tanah_non_depresiasi' : (asset.usefulLifeGroup || ''));
    setFormUsefulLife(isNonDepr ? 'Tidak Disusutkan' : (asset.usefulLife || '5 Tahun'));
    setFormSalvageValue(asset.salvageValue || 0);
    setFormCondition(asset.condition || 'Baik');
    setFormStatus(asset.status || 'Aktif');
    setFormPhotoUrl(asset.photoUrl || '');
    setFormLastMaintenance(asset.lastMaintenance || '');
    setFormNextMaintenance(asset.nextMaintenance || '');
    setFormNotes(asset.notes || '');
    setFormPortfolioStatus(getAssetPortfolioStatus(asset));
    setFormAssetClassPer51(getAssetClassPer51(asset));
    setFormDisposalStage(asset.disposalStage || '');
    setFormIdleSince(asset.idleSince || '');
    setFormPicUser(asset.picUser || '');
    setFormIsTagged(isAssetTagged(asset));
    setFormError(null);
    if (asset.driveFileUrl && asset.driveFileName) {
      setDriveFile({
        id: '',
        name: asset.driveFileName,
        url: asset.driveFileUrl
      });
      setManualDriveUrl(asset.driveFileUrl);
      setManualDriveName(asset.driveFileName);
    } else {
      setDriveFile(null);
      setManualDriveUrl('');
      setManualDriveName('');
    }
    setIsModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !googleAccessToken) return;

    setUploadingFile(true);
    try {
      const driveToken = getCachedDriveToken() || (await requestGoogleDriveAccess());
      if (!driveToken) {
        throw new Error('Izin akses Google Drive belum diberikan. Anda juga dapat menempelkan tautan Google Drive pada Opsi B.');
      }

      const metadata = {
        name: file.name,
        mimeType: file.type,
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${driveToken}`,
        },
        body: form,
      });

      if (!response.ok) {
        throw new Error('Gagal mengunggah ke Google Drive');
      }

      const resData = await response.json();
      
      // Update permissions so everyone with the link can view
      try {
        await fetch(`https://www.googleapis.com/drive/v3/files/${resData.id}/permissions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${driveToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            role: 'reader',
            type: 'anyone'
          })
        });
      } catch (errPermission) {
        console.warn('Gagal mengatur visibilitas berkas Google Drive:', errPermission);
      }

      setDriveFile({
        id: resData.id,
        name: resData.name,
        url: resData.webViewLink
      });
      setManualDriveUrl(resData.webViewLink);
      setManualDriveName(resData.name);

      alert(`Sukses unggah "${file.name}" ke Google Drive!`);
    } catch (err: any) {
      alert(`Gagal upload: ${err.message}`);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleLastMaintenanceChange = (val: string) => {
    setFormLastMaintenance(val);
    if (val) {
      const date = new Date(val);
      date.setMonth(date.getMonth() + 6);
      const nextDateStr = date.toISOString().split('T')[0];
      setFormNextMaintenance(nextDateStr);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formCode.trim() || !formName.trim()) {
      setFormError('Kode Aset dan Nama Barang wajib diisi.');
      return;
    }
    if (!formPortfolioStatus) {
      setFormError('Status Portofolio (PER-51) wajib dipilih (Status A / B / C / D).');
      return;
    }
    if (!formAssetClassPer51) {
      setFormError('Kelas Aset (PER-51) wajib dipilih dari 8 kelas baku.');
      return;
    }

    const assetPayload: Omit<FixedAsset, 'id' | 'createdAt'> = {
      code: formCode,
      name: formName,
      brand: formBrand,
      ownership: formOwnership,
      area: formArea,
      location: formLocation,
      room: formRoom.trim(),
      category: formCategory,
      type: formType,
      classification: formClassification,
      acquisitionDate: formAcquisitionDate,
      acquisitionCost: Number(formAcquisitionCost) || 0,
      usefulLife: formUsefulLife,
      salvageValue: Number(formSalvageValue) || 0,
      depreciationMethod: formDepreciationMethod || 'Garis Lurus',
      usefulLifeGroup: formTaxGroup || '',
      condition: formCondition,
      status: formStatus,
      photoUrl: formPhotoUrl,
      driveFileUrl: manualDriveUrl.trim() || driveFile?.url || '',
      driveFileName: manualDriveName.trim() || driveFile?.name || (manualDriveUrl.trim() ? 'Lampiran Berkas' : ''),
      lastMaintenance: formLastMaintenance,
      nextMaintenance: formNextMaintenance,
      notes: formNotes,
      portfolioStatus: formPortfolioStatus,
      assetClassPer51: formAssetClassPer51,
      disposalStage: formDisposalStage,
      idleSince: formPortfolioStatus === 'D' ? formIdleSince : '',
      picUser: formPicUser.trim(),
      isTagged: formIsTagged
    };

    try {
      if (editingAsset) {
        await onUpdateAsset(editingAsset.id, assetPayload);
      } else {
        await onAddAsset(assetPayload);
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err: any) {
      setFormError(`Gagal menyimpan aset: ${err.message}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus aset ini dari database?')) {
      try {
        await onDeleteAsset(id);
      } catch (err: any) {
        alert(`Gagal menghapus aset: ${err.message}`);
      }
    }
  };

  // Enrich every asset once with deterministic PER-51 values & live book value
  const currentYearMonth = new Date().toISOString().slice(0, 7);
  const enrichedAssets = React.useMemo(() => {
    return assets.map(a => ({
      raw: a,
      portfolioStatus: getAssetPortfolioStatus(a),
      assetClassPer51: getAssetClassPer51(a),
      ownershipGroup: getOwnershipGroup(a),
      isTagged: isAssetTagged(a),
      isZombie: isZombieAsset(a),
      disposalStage: getAssetDisposalStage(a),
      bookValue: getAssetBookValue(a, currentYearMonth),
      acquisitionYear: getAssetAcquisitionYear(a)
    }));
  }, [assets, currentYearMonth]);

  const availableYears = React.useMemo(() => {
    const yrs = new Set<string>();
    enrichedAssets.forEach(item => {
      if (item.acquisitionYear !== '-') yrs.add(item.acquisitionYear);
    });
    return Array.from(yrs).sort().reverse();
  }, [enrichedAssets]);

  // Filter Aset (Global Search + Legacy dropdowns + 10 PER-51 Column Filters)
  const filteredEnriched = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const fCode = colFilterCode.trim().toLowerCase();
    const fName = colFilterName.trim().toLowerCase();
    const fLoc = colFilterLocation.trim().toLowerCase();
    const fPic = colFilterPic.trim().toLowerCase();

    return enrichedAssets.filter(item => {
      const asset = item.raw;

      const matchesSearch =
        !q ||
        (asset.code || '').toLowerCase().includes(q) ||
        (asset.name || '').toLowerCase().includes(q) ||
        (asset.brand && asset.brand.toLowerCase().includes(q)) ||
        (asset.location && asset.location.toLowerCase().includes(q)) ||
        (asset.room && asset.room.toLowerCase().includes(q)) ||
        (asset.ownership && asset.ownership.toLowerCase().includes(q)) ||
        (asset.area && asset.area.toLowerCase().includes(q)) ||
        (asset.category && asset.category.toLowerCase().includes(q)) ||
        (asset.classification && asset.classification.toLowerCase().includes(q)) ||
        (asset.type && asset.type.toLowerCase().includes(q)) ||
        (asset.picUser && asset.picUser.toLowerCase().includes(q)) ||
        item.assetClassPer51.toLowerCase().includes(q);

      const matchesCondition = conditionFilter === 'Semua' || asset.condition === conditionFilter;
      const matchesStatus = statusFilter === 'Semua' || asset.status === statusFilter;
      const matchesLocationSelect = locationFilter === 'Semua' || asset.location === locationFilter;

      const matchesCode = !fCode || (asset.code || '').toLowerCase().includes(fCode);
      const matchesName = !fName || (asset.name || '').toLowerCase().includes(fName);
      const matchesPortfolio = colFilterPortfolio === 'Semua' || item.portfolioStatus === colFilterPortfolio;
      const matchesAssetClass = colFilterAssetClass === 'Semua' || item.assetClassPer51 === colFilterAssetClass;
      const matchesOwnership = colFilterOwnership === 'Semua' || item.ownershipGroup === colFilterOwnership;
      const matchesLocText =
        !fLoc ||
        (asset.location || '').toLowerCase().includes(fLoc) ||
        (asset.area || '').toLowerCase().includes(fLoc) ||
        (asset.room || '').toLowerCase().includes(fLoc);
      const matchesPic = !fPic || (asset.picUser || asset.createdByName || '').toLowerCase().includes(fPic);
      const matchesTagging =
        colFilterTagging === 'Semua' ||
        (colFilterTagging === 'Sudah Ter-tag' && item.isTagged) ||
        (colFilterTagging === 'Belum Ter-tag' && !item.isTagged) ||
        (colFilterTagging === 'Zombie Asset (Rp0/Rp1)' && item.isZombie);
      const matchesYear = colFilterYear === 'Semua' || item.acquisitionYear === colFilterYear;

      return (
        matchesSearch &&
        matchesCondition &&
        matchesStatus &&
        matchesLocationSelect &&
        matchesCode &&
        matchesName &&
        matchesPortfolio &&
        matchesAssetClass &&
        matchesOwnership &&
        matchesLocText &&
        matchesPic &&
        matchesTagging &&
        matchesYear
      );
    });
  }, [
    enrichedAssets,
    searchTerm,
    conditionFilter,
    statusFilter,
    locationFilter,
    colFilterCode,
    colFilterName,
    colFilterPortfolio,
    colFilterAssetClass,
    colFilterOwnership,
    colFilterLocation,
    colFilterPic,
    colFilterTagging,
    colFilterYear
  ]);

  // Sort Aset
  const sortedEnriched = React.useMemo(() => {
    return [...filteredEnriched].sort((a, b) => {
      let valA: string | number = '';
      let valB: string | number = '';

      if (sortColumn === 'bookValue') {
        valA = a.bookValue;
        valB = b.bookValue;
      } else if (sortColumn === 'portfolioStatus') {
        valA = a.portfolioStatus;
        valB = b.portfolioStatus;
      } else if (sortColumn === 'assetClassPer51') {
        valA = a.assetClassPer51.toLowerCase();
        valB = b.assetClassPer51.toLowerCase();
      } else if (sortColumn === 'acquisitionYear') {
        valA = a.acquisitionYear;
        valB = b.acquisitionYear;
      } else {
        const ra = a.raw[sortColumn as keyof FixedAsset];
        const rb = b.raw[sortColumn as keyof FixedAsset];
        valA = typeof ra === 'number' ? ra : String(ra || '').toLowerCase();
        valB = typeof rb === 'number' ? rb : String(rb || '').toLowerCase();
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredEnriched, sortColumn, sortDirection]);

  // Pagination Slice
  const totalPages = Math.ceil(sortedEnriched.length / itemsPerPage) || 1;
  const paginatedEnriched = sortedEnriched.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Dynamic Auto-Sum Summary Bar calculations (real-time from filtered result)
  const filteredTotalCount = filteredEnriched.length;
  const filteredTotalCost = React.useMemo(
    () => filteredEnriched.reduce((sum, i) => sum + (Number(i.raw.acquisitionCost) || 0), 0),
    [filteredEnriched]
  );
  const filteredTotalBookValue = React.useMemo(
    () => filteredEnriched.reduce((sum, i) => sum + i.bookValue, 0),
    [filteredEnriched]
  );
  const filteredPortfolioCounts = React.useMemo(() => {
    const counts = { A: 0, B: 0, C: 0, D: 0 };
    filteredEnriched.forEach(i => {
      counts[i.portfolioStatus] += 1;
    });
    return counts;
  }, [filteredEnriched]);
  const filteredGoodCount = React.useMemo(
    () => filteredEnriched.filter(i => i.raw.condition === 'Baik').length,
    [filteredEnriched]
  );
  const filteredBrokenCount = React.useMemo(
    () => filteredEnriched.filter(i => i.raw.condition === 'Rusak Ringan' || i.raw.condition === 'Rusak Berat').length,
    [filteredEnriched]
  );

  // Export Excel (filtered rows)
  const handleExport = () => {
    const exportData = sortedEnriched.map(item => {
      const a = item.raw;
      const maintInfo = maintenanceSummaryMap[a.id] || maintenanceSummaryMap[a.code] || { totalCost: 0, count: 0 };
      const transList = mutationSummaryMap[a.id] || mutationSummaryMap[a.code] || [];
      return {
        'ID Aset': a.id,
        'Kode Aset': a.code,
        'Nama Barang': a.name,
        'Status Portofolio (PER-51)': getPortfolioMeta(item.portfolioStatus).label,
        'Kelas Aset (PER-51)': item.assetClassPer51,
        'Aset / LVA': a.classification || 'Aset',
        'Merk & Tipe': a.brand || '',
        'Kepemilikan': a.ownership || '',
        'Grup Kepemilikan (PER-51)': item.ownershipGroup,
        'Area': a.area || '',
        'Lokasi': a.location || '',
        'Detail Ruangan': a.room || '',
        'PIC / User': a.picUser || '',
        'Kategori': a.category || '',
        'Jenis': a.type || '',
        'Tanggal Perolehan': a.acquisitionDate || '',
        'Tahun Perolehan': item.acquisitionYear,
        'Nilai Perolehan (IDR)': a.acquisitionCost || 0,
        'Nilai Buku / NBV (IDR)': Math.round(item.bookValue),
        'Status Tagging': item.isTagged ? 'Sudah Ter-tag' : 'Belum Ter-tag',
        'Zombie Asset': item.isZombie ? 'Ya (Rp0/Rp1)' : 'Tidak',
        'Tahap Disposal': item.disposalStage || '-',
        'Metode Depresiasi': a.depreciationMethod || 'Garis Lurus',
        'Golongan Pajak': a.usefulLifeGroup || '',
        'Masa Manfaat': a.usefulLife || '',
        'Nilai Residu (IDR)': a.salvageValue || 0,
        'Total Biaya Maintenance (IDR)': maintInfo.totalCost,
        'Frekuensi Maintenance': maintInfo.count,
        'Jumlah Riwayat Mutasi': transList.length,
        'Kondisi': a.condition || '',
        'Status': a.status || '',
        'Foto Aset': a.photoUrl || '',
        'Lampiran GDrive': a.driveFileUrl || '',
        'Keterangan': a.notes || '',
        'Tanggal Input': a.createdAt
      };
    });
    exportToExcel(exportData, 'Database_Fixed_Assets_PER51_TMII', 'Aset_Tetap');
  };

  // Export CSV (filtered rows, choosing visible columns only or all columns)
  const handleExportCsv = (scope: 'visible' | 'all') => {
    const getCellText = (item: (typeof sortedEnriched)[number], key: string): string => {
      const a = item.raw;
      switch (key) {
        case 'code': return a.code || '';
        case 'name': return a.name || '';
        case 'portfolioStatus': return getPortfolioMeta(item.portfolioStatus).label;
        case 'assetClassPer51': return item.assetClassPer51;
        case 'ownership': return a.ownership || '';
        case 'location': return a.room ? `${a.location || ''} - ${a.room}` : (a.location || '');
        case 'picUser': return a.picUser || '';
        case 'acquisitionCost': return String(Math.round(Number(a.acquisitionCost) || 0));
        case 'bookValue': return String(Math.round(item.bookValue));
        case 'condition': return a.condition || '';
        case 'tagging': return item.isZombie ? 'Zombie (Rp0/Rp1)' : (item.isTagged ? 'Sudah Ter-tag' : 'Belum Ter-tag');
        case 'status': return a.status || '';
        case 'brand': return a.brand || '';
        case 'area': return a.area || '';
        case 'category': return a.category || '';
        case 'type': return a.type || '';
        case 'acquisitionDate': return a.acquisitionDate || '';
        case 'usefulLife': return a.usefulLife || '';
        case 'classification': return a.classification || 'Aset';
        case 'disposalStage': return item.disposalStage || '-';
        case 'photoUrl': return a.photoUrl || '';
        case 'registrationLog': return a.createdByName || a.createdBy || '';
        default: return '';
      }
    };

    const colsToExport = scope === 'visible' ? orderedVisibleColumns : ALL_TABLE_COLUMNS;
    const headerRow = colsToExport.map(c => c.label);
    const dataRows = sortedEnriched.map(item => colsToExport.map(c => getCellText(item, c.key)));
    const csv = [headerRow, ...dataRows]
      .map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aset-tetap-per51-${scope === 'visible' ? 'kolom-tampil' : 'semua-kolom'}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setShowExportCsvMenu(false);
  };

  return (
    <div className="space-y-3.5 sm:space-y-6" id="assets-module">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4" id="assets-header">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-gray-900 tracking-tight leading-snug">Database Fixed Asset</h1>
          <p className="text-[11px] sm:text-sm text-gray-500 mt-0.5 leading-snug">Kelola aset fisik, kondisi terkini, dan jadwal pemeliharaan berkala</p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
          {isAdmin && (
            <button 
              onClick={() => setIsImportOpen(!isImportOpen)}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 font-semibold text-[11px] sm:text-sm py-2 px-2.5 sm:py-2 sm:px-4 rounded-lg sm:rounded-xl shadow-xs transition-colors cursor-pointer border border-transparent ${
                isImportOpen 
                  ? 'text-white' 
                  : 'bg-white hover:bg-gray-50 text-gray-700 shadow-sm'
              }`}
              style={{ backgroundColor: isImportOpen ? theme.primaryColor : undefined }}
              id="btn-import-assets-toggle"
            >
              <FileSpreadsheet className={`w-3.5 h-3.5 sm:w-[18px] sm:h-[18px] shrink-0 ${isImportOpen ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">Import Excel/CSV</span>
            </button>
          )}
          {onNavigateToDepreciation && (
            <button 
              onClick={onNavigateToDepreciation}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] sm:text-sm py-2 px-2.5 sm:py-2 sm:px-4 rounded-lg sm:rounded-xl shadow-xs transition-colors cursor-pointer border border-emerald-200/80"
              id="btn-navigate-depreciation"
            >
              <Calculator className="w-3.5 h-3.5 sm:w-[18px] sm:h-[18px] text-emerald-700 shrink-0" />
              <span className="truncate">Depresiasi</span>
            </button>
          )}
          {isAdmin && (
            <button 
              type="button"
              onClick={() => setIsBatchCodeModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-semibold text-[11px] sm:text-sm py-2 px-2.5 sm:py-2 sm:px-4 rounded-lg sm:rounded-xl shadow-xs transition-colors cursor-pointer border border-indigo-200/80"
              id="btn-batch-generate-codes"
              title="Generate dan Standarisasi Semua Kode Aset TMII"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-[18px] sm:h-[18px] text-indigo-600 shrink-0" />
              <span className="truncate">Generate Kode</span>
            </button>
          )}
          <div className="relative" ref={exportCsvRef}>
            <button
              type="button"
              onClick={() => setShowExportCsvMenu(v => !v)}
              className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-[11px] sm:text-sm py-2 px-2.5 sm:py-2 sm:px-3.5 rounded-lg sm:rounded-xl shadow-xs transition-colors cursor-pointer"
              id="btn-export-csv-assets"
            >
              <Download className="w-3.5 h-3.5 sm:w-[16px] sm:h-[16px] text-slate-600 shrink-0" />
              <span className="truncate">Export CSV</span>
              <ChevronDown size={13} className="text-slate-400 shrink-0" />
            </button>
            {showExportCsvMenu && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-[#1A1A1E] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl z-40 p-1.5 space-y-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleExportCsv('visible')}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 font-semibold text-slate-800 dark:text-neutral-100 cursor-pointer"
                >
                  Kolom Tampil Saja ({orderedVisibleColumns.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('all')}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 font-semibold text-slate-800 dark:text-neutral-100 cursor-pointer"
                >
                  Semua Kolom ({ALL_TABLE_COLUMNS.length})
                </button>
              </div>
            )}
          </div>
          <button 
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-[11px] sm:text-sm py-2 px-2.5 sm:py-2 sm:px-4 rounded-lg sm:rounded-xl shadow-xs transition-colors cursor-pointer"
            id="btn-export-assets"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 sm:w-[18px] sm:h-[18px] text-emerald-600 shrink-0" />
            <span className="truncate">Ekspor Excel</span>
          </button>
          <button 
            onClick={handleOpenAddModal}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 sm:gap-2 text-white font-semibold text-xs sm:text-sm py-2 px-3 sm:py-2 sm:px-4 rounded-lg sm:rounded-xl shadow-md transition-colors cursor-pointer"
            style={{ backgroundColor: theme.primaryColor }}
            id="btn-add-asset"
          >
            <Plus className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
            <span>Registrasi Aset</span>
          </button>
        </div>
      </div>

      {/* Import Panel Drawer */}
      <AnimatePresence>
        {isImportOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <ImportDataPanel 
              type="fixed-assets"
              onImport={async (parsedRows) => {
                for (const row of parsedRows) {
                  await onAddAsset(row);
                }
                setIsImportOpen(false);
              }}
              onClose={() => setIsImportOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Auto-Sum Summary Bar (real-time with active filters) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5" id="assets-autosum-bar">
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.015)] border border-slate-100">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
            Unit Terfilter
          </span>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums leading-tight">
            {filteredTotalCount.toLocaleString('id-ID')}
            <span className="text-xs font-medium text-slate-400 ml-1">
              / {assets.length.toLocaleString('id-ID')}
            </span>
          </p>
          <p className="text-[10.5px] text-slate-500 mt-1 tabular-nums">
            Baik: <strong className="text-emerald-700">{filteredGoodCount}</strong> · Rusak: <strong className="text-rose-600">{filteredBrokenCount}</strong>
          </p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.015)] border border-slate-100">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
            Total Nilai Perolehan
          </span>
          <p className="text-sm sm:text-lg font-extrabold text-slate-900 mt-1 truncate tabular-nums" title={`Rp ${Math.round(filteredTotalCost).toLocaleString('id-ID')}`}>
            Rp {Math.round(filteredTotalCost).toLocaleString('id-ID')}
          </p>
          <p className="text-[10.5px] text-slate-500 mt-1 font-mono tabular-nums">
            {formatCompactRupiah(filteredTotalCost)}
          </p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.015)] border border-slate-100">
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
            Total Nilai Buku (NBV)
          </span>
          <p className="text-sm sm:text-lg font-extrabold text-emerald-700 mt-1 truncate tabular-nums" title={`Rp ${Math.round(filteredTotalBookValue).toLocaleString('id-ID')}`}>
            Rp {Math.round(filteredTotalBookValue).toLocaleString('id-ID')}
          </p>
          <p className="text-[10.5px] text-slate-500 mt-1 font-mono tabular-nums">
            {formatCompactRupiah(filteredTotalBookValue)}
          </p>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.015)] border border-slate-100">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
            Status Portofolio (A/B/C/D)
          </span>
          <div className="flex flex-wrap items-center gap-1.5 mt-2 tabular-nums">
            {PER51_PORTFOLIO_STATUSES.map(meta => (
              <button
                key={meta.code}
                type="button"
                onClick={() => setColFilterPortfolio(prev => (prev === meta.code ? 'Semua' : meta.code))}
                title={meta.label}
                className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold cursor-pointer transition-all ${meta.badgeClass} ${
                  colFilterPortfolio === meta.code ? 'ring-2 ring-offset-1 ring-slate-400' : ''
                }`}
              >
                {meta.code}: {filteredPortfolioCounts[meta.code]}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">Klik badge untuk filter cepat</p>
        </div>
      </div>

      {/* Filter, Search, Column Visibility Picker & Sorting Panel */}
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.015)] border border-slate-100 space-y-3" id="assets-filter-panel">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          {/* Global Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={15} />
            <input 
              type="text" 
              placeholder="Cari kode, nama, lokasi, PIC, kelas aset..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-20 py-2 bg-slate-50 text-gray-700 rounded-xl text-xs sm:text-sm focus:outline-none border border-slate-200/70"
            />
            <button
              type="button"
              onClick={() => setIsQRScannerOpen(true)}
              className="absolute right-1.5 top-1.5 p-1 px-2 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[10px] font-bold"
              title="Scan QR Code Aset (Kamera)"
            >
              <Camera size={13} />
              <span className="hidden sm:inline">Scan QR</span>
            </button>
          </div>

          {/* Right Controls: Sort + Filter Kolom + Atur Kolom + Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <select 
              value={sortColumn}
              onChange={e => setSortColumn(e.target.value)}
              className="py-2 px-3 bg-slate-50 text-gray-700 rounded-xl text-xs font-semibold focus:outline-none border border-slate-200/70 cursor-pointer"
              title="Urutkan Kolom"
            >
              <option value="code">Urut: Kode Aset</option>
              <option value="name">Urut: Nama Barang</option>
              <option value="portfolioStatus">Urut: Status PER-51</option>
              <option value="assetClassPer51">Urut: Kelas PER-51</option>
              <option value="acquisitionCost">Urut: Nilai Perolehan</option>
              <option value="bookValue">Urut: Nilai Buku</option>
              <option value="acquisitionYear">Urut: Tahun Perolehan</option>
              <option value="location">Urut: Lokasi</option>
              <option value="condition">Urut: Kondisi</option>
              <option value="status">Urut: Status</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
              className="p-2 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer text-gray-600 border border-slate-200/70"
              title="Balikkan Arah Urutan"
            >
              <ArrowUpDown size={15} />
            </button>

            <button
              type="button"
              onClick={() => setShowColumnFilters(v => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                showColumnFilters || hasActiveFilter
                  ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/70'
              }`}
              id="btn-toggle-col-filters"
            >
              <Filter size={14} />
              <span>Filter Kolom</span>
            </button>

            {/* Column Visibility Picker */}
            <div className="relative" ref={colPickerRef}>
              <button
                type="button"
                onClick={() => setShowColumnPicker(v => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/70 transition-colors cursor-pointer"
                id="btn-column-picker"
              >
                <Columns3 size={14} />
                <span>Atur Kolom</span>
              </button>
              {showColumnPicker && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-[#1A1A1E] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl z-40 p-3 space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/10">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-neutral-100 uppercase tracking-wider">
                      Tampilkan Kolom
                    </span>
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setVisibleColumns(ALL_TABLE_COLUMNS.map(c => c.key))}
                        className="text-blue-600 hover:underline cursor-pointer"
                      >
                        Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleColumns(DEFAULT_VISIBLE_COL_KEYS)}
                        className="text-slate-500 hover:underline cursor-pointer"
                      >
                        Default
                      </button>
                    </div>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
                    {ALL_TABLE_COLUMNS.map(col => {
                      const checked = activeColSet.has(col.key);
                      return (
                        <label
                          key={col.key}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                            col.locked
                              ? 'opacity-65 cursor-not-allowed'
                              : 'hover:bg-slate-50 dark:hover:bg-white/10 cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={col.locked}
                            onChange={() => toggleColumnVisibility(col.key)}
                            className="rounded accent-neutral-900 cursor-pointer"
                          />
                          <span className="font-medium text-slate-800 dark:text-neutral-100 truncate">
                            {col.label}
                          </span>
                          {col.locked && (
                            <span className="ml-auto text-[9px] font-mono text-slate-400">Terkunci</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                id="btn-reset-filters"
              >
                <RotateCcw size={13} />
                <span>Reset Filter</span>
              </button>
            )}
          </div>
        </div>

        {/* Flexible Per-Column Filter Grid */}
        <AnimatePresence>
          {showColumnFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Kode / No Aset</label>
                  <input
                    type="text"
                    value={colFilterCode}
                    onChange={e => setColFilterCode(e.target.value)}
                    placeholder="Mis: BMN / LVA..."
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Nama Aset</label>
                  <input
                    type="text"
                    value={colFilterName}
                    onChange={e => setColFilterName(e.target.value)}
                    placeholder="Filter nama..."
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Status Portofolio</label>
                  <select
                    value={colFilterPortfolio}
                    onChange={e => setColFilterPortfolio(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Semua">Semua (A/B/C/D)</option>
                    {PER51_PORTFOLIO_STATUSES.map(p => (
                      <option key={p.code} value={p.code}>{p.filterLabel}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Kelas Aset (PER-51)</label>
                  <select
                    value={colFilterAssetClass}
                    onChange={e => setColFilterAssetClass(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Semua">Semua Kelas</option>
                    {PER51_ASSET_CLASSES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Status Kepemilikan</label>
                  <select
                    value={colFilterOwnership}
                    onChange={e => setColFilterOwnership(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Semua">Semua Entitas</option>
                    {PER51_OWNERSHIP_GROUPS.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Lokasi / Area</label>
                  <input
                    type="text"
                    value={colFilterLocation}
                    onChange={e => setColFilterLocation(e.target.value)}
                    placeholder="Lokasi, wilayah, ruang..."
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">PIC / User</label>
                  <input
                    type="text"
                    value={colFilterPic}
                    onChange={e => setColFilterPic(e.target.value)}
                    placeholder="Nama PIC / penginput..."
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Kondisi</label>
                  <select
                    value={conditionFilter}
                    onChange={e => setConditionFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Semua">Semua Kondisi</option>
                    <option value="Baik">Baik</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                    <option value="Demolished">Demolished</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Status Tagging</label>
                  <select
                    value={colFilterTagging}
                    onChange={e => setColFilterTagging(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Semua">Semua Tagging</option>
                    {PER51_TAGGING_OPTIONS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Tahun Perolehan</label>
                  <select
                    value={colFilterYear}
                    onChange={e => setColFilterYear(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Semua">Semua Tahun</option>
                    {availableYears.map(yr => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Status Operasional</label>
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="Semua">Semua Status</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Non-Aktif">Non-Aktif</option>
                    <option value="Diperbaiki">Diperbaiki</option>
                    <option value="Dihapuskan">Dihapuskan</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Asset Table with Sticky Left (Kode/Nama) & Sticky Right (Aksi) */}
      <div className="bg-white rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.015)] border border-slate-100 overflow-hidden" id="assets-table-wrapper">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                {orderedVisibleColumns.map(col => {
                  const isStickyCode = col.key === 'code';
                  const isStickyName = col.key === 'name';
                  const stickyClass = isStickyCode
                    ? 'sticky left-0 z-20 bg-slate-50 shadow-[1px_0_0_rgba(0,0,0,0.05)]'
                    : isStickyName
                    ? 'sticky z-20 bg-slate-50 shadow-[2px_0_8px_-4px_rgba(0,0,0,0.08)]'
                    : '';
                  return (
                    <th
                      key={col.key}
                      style={{
                        width: colWidths[col.key] || 130,
                        minWidth: colWidths[col.key] || 130,
                        left: isStickyName ? colWidths.code : undefined
                      }}
                      className={`py-3.5 px-3.5 whitespace-nowrap relative group select-none ${stickyClass}`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{col.label}</span>
                        <div
                          onMouseDown={(e) => startResize(e, col.key)}
                          className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-indigo-500/40 active:bg-indigo-600 bg-transparent z-30"
                        />
                      </div>
                    </th>
                  );
                })}
                <th className="sticky right-0 z-20 bg-slate-50 shadow-[-2px_0_8px_-4px_rgba(0,0,0,0.08)] py-3.5 px-3 text-center whitespace-nowrap w-28 min-w-[112px]">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {paginatedEnriched.length === 0 ? (
                <tr>
                  <td colSpan={orderedVisibleColumns.length + 1} className="text-center py-12 text-gray-400">
                    Tidak ada aset tetap yang sesuai dengan filter aktif.
                  </td>
                </tr>
              ) : (
                paginatedEnriched.map(item => {
                  const asset = item.raw;
                  const meta = getPortfolioMeta(item.portfolioStatus);
                  return (
                    <tr key={asset.id} className="group hover:bg-slate-50 transition-colors">
                      {orderedVisibleColumns.map(col => {
                        const isStickyCode = col.key === 'code';
                        const isStickyName = col.key === 'name';
                        const stickyTdClass = isStickyCode
                          ? 'sticky left-0 z-10 bg-white group-hover:bg-slate-50 shadow-[1px_0_0_rgba(0,0,0,0.05)]'
                          : isStickyName
                          ? 'sticky z-10 bg-white group-hover:bg-slate-50 shadow-[2px_0_8px_-4px_rgba(0,0,0,0.08)]'
                          : '';
                        const tdStyle: React.CSSProperties = {
                          width: colWidths[col.key] || 130,
                          minWidth: colWidths[col.key] || 130,
                          left: isStickyName ? colWidths.code : undefined
                        };

                        switch (col.key) {
                          case 'code':
                            return (
                              <td key={col.key} style={tdStyle} className={`py-3 px-3.5 ${stickyTdClass}`}>
                                <div
                                  className="font-mono text-[10px] font-bold inline-block px-1.5 py-0.5 rounded-md truncate max-w-full"
                                  style={{ backgroundColor: `${theme.primaryColor}15`, color: theme.primaryColor }}
                                  title={asset.code}
                                >
                                  {asset.code}
                                </div>
                              </td>
                            );
                          case 'name':
                            return (
                              <td key={col.key} style={tdStyle} className={`py-3 px-3.5 font-semibold text-gray-900 ${stickyTdClass}`}>
                                <div className="truncate max-w-[200px]" title={asset.name}>
                                  {asset.name}
                                </div>
                              </td>
                            );
                          case 'portfolioStatus':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${meta.badgeClass}`}
                                  title={meta.label}
                                >
                                  {meta.filterLabel}
                                </span>
                              </td>
                            );
                          case 'assetClassPer51':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-slate-700 font-medium">
                                <div className="truncate max-w-[160px]" title={item.assetClassPer51}>
                                  {item.assetClassPer51}
                                </div>
                              </td>
                            );
                          case 'ownership':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-600">
                                <div className="truncate max-w-[140px]" title={asset.ownership || item.ownershipGroup}>
                                  {asset.ownership || item.ownershipGroup}
                                </div>
                              </td>
                            );
                          case 'location':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-500">
                                <div className="space-y-0.5 max-w-[155px]" title={asset.room ? `${asset.location} — ${asset.room}` : (asset.location || '-')}>
                                  <div className="truncate flex items-center gap-1">
                                    <MapPin size={10} className="text-gray-400 shrink-0" />
                                    <span className="truncate">{asset.location || '-'}</span>
                                  </div>
                                  {asset.room && (
                                    <div className="truncate text-[10px] font-semibold text-indigo-700 pl-3.5">
                                      {asset.room}
                                    </div>
                                  )}
                                </div>
                              </td>
                            );
                          case 'picUser':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-700">
                                <div className="truncate max-w-[125px]" title={asset.picUser || asset.createdByName || '-'}>
                                  {asset.picUser || asset.createdByName || '-'}
                                </div>
                              </td>
                            );
                          case 'acquisitionCost':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                                Rp {(Number(asset.acquisitionCost) || 0).toLocaleString('id-ID')}
                              </td>
                            );
                          case 'bookValue':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 font-semibold text-emerald-700 whitespace-nowrap tabular-nums">
                                Rp {Math.round(item.bookValue).toLocaleString('id-ID')}
                              </td>
                            );
                          case 'condition':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                                  asset.condition === 'Baik' ? 'bg-emerald-50 text-emerald-700' :
                                  asset.condition === 'Rusak Ringan' ? 'bg-amber-50 text-amber-700' :
                                  asset.condition === 'Rusak Berat' ? 'bg-red-50 text-red-700' :
                                  asset.condition === 'Demolished' ? 'bg-slate-200 text-slate-800' :
                                  'bg-slate-100 text-slate-700'
                                }`}>
                                  {asset.condition === 'Baik' && <CheckCircle size={10} />}
                                  {asset.condition === 'Rusak Ringan' && <AlertTriangle size={10} />}
                                  {asset.condition === 'Rusak Berat' && <ShieldAlert size={10} />}
                                  {asset.condition === 'Demolished' && <Trash2 size={10} />}
                                  {asset.condition}
                                </span>
                              </td>
                            );
                          case 'tagging':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5">
                                {item.isZombie ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
                                    Zombie (Rp0/1)
                                  </span>
                                ) : item.isTagged ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                                    <QrCode size={10} /> Ter-tag
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                                    Belum Ter-tag
                                  </span>
                                )}
                              </td>
                            );
                          case 'status':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap ${
                                  asset.status === 'Aktif' ? 'bg-green-100 text-green-800' :
                                  asset.status === 'Diperbaiki' ? 'bg-amber-100 text-amber-800' :
                                  asset.status === 'Dihapuskan' ? 'bg-gray-200 text-gray-800' :
                                  'bg-slate-100 text-slate-800'
                                }`}>
                                  {asset.status}
                                </span>
                              </td>
                            );
                          case 'brand':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-800 font-medium">
                                <div className="truncate max-w-[125px]" title={asset.brand || '-'}>{asset.brand || '-'}</div>
                              </td>
                            );
                          case 'area':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-600">
                                <div className="truncate max-w-[115px]">{asset.area || '-'}</div>
                              </td>
                            );
                          case 'category':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-600">
                                <div className="truncate max-w-[125px]">{asset.category || '-'}</div>
                              </td>
                            );
                          case 'type':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-600">
                                <div className="truncate max-w-[125px]">{asset.type || '-'}</div>
                              </td>
                            );
                          case 'acquisitionDate':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-600 whitespace-nowrap font-mono text-[11px]">
                                {asset.acquisitionDate || '-'}
                              </td>
                            );
                          case 'usefulLife':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-600 whitespace-nowrap">
                                {asset.usefulLife || '-'}
                              </td>
                            );
                          case 'classification':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5">
                                <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  asset.classification === 'LVA' 
                                    ? 'bg-purple-50 text-purple-700 border border-purple-100' 
                                    : 'bg-blue-50 text-blue-700 border border-blue-100'
                                }`}>
                                  {asset.classification || 'Aset'}
                                </span>
                              </td>
                            );
                          case 'disposalStage':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5 text-gray-600 whitespace-nowrap">
                                {item.disposalStage ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                                    {item.disposalStage}
                                  </span>
                                ) : '-'}
                              </td>
                            );
                          case 'photoUrl':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5">
                                <div className="flex flex-col gap-1">
                                  {asset.photoUrl ? (
                                    <a href={asset.photoUrl} target="_blank" rel="noreferrer" className="text-[10px] text-blue-600 hover:underline flex items-center gap-0.5 font-semibold">
                                      <span>Lihat Foto</span><ExternalLink size={10} />
                                    </a>
                                  ) : (
                                    <span className="text-gray-400 text-[10px]">Tanpa Foto</span>
                                  )}
                                  {asset.driveFileUrl && (
                                    <a href={asset.driveFileUrl} target="_blank" rel="noreferrer" className="text-[10px] text-emerald-600 hover:underline flex items-center gap-0.5 font-bold">
                                      <Paperclip size={10} /><span className="truncate max-w-[75px]">{asset.driveFileName || 'GDrive'}</span>
                                    </a>
                                  )}
                                </div>
                              </td>
                            );
                          case 'registrationLog':
                            return (
                              <td key={col.key} style={tdStyle} className="py-3 px-3.5">
                                <div className="flex flex-col max-w-[140px]">
                                  <span className="font-semibold text-slate-800 truncate">{asset.createdByName || (asset.createdBy ? asset.createdBy.split('@')[0] : 'Staf TMII')}</span>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {asset.createdAt ? new Date(asset.createdAt).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                                  </span>
                                </div>
                              </td>
                            );
                          default:
                            return <td key={col.key} className="py-3 px-3.5">-</td>;
                        }
                      })}
                      <td className="sticky right-0 z-10 bg-white group-hover:bg-slate-50 shadow-[-2px_0_8px_-4px_rgba(0,0,0,0.08)] py-3 px-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button 
                            onClick={() => setScheduleModalAsset(asset)}
                            className="p-1 text-emerald-700 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                            title="Perhitungan Depresiasi & Jadwal Nilai Buku"
                          >
                            <Calculator size={14} />
                          </button>
                          <button 
                            onClick={() => setSummaryAssetToPrint(asset)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                            title="Cetak Summary Aset / Save PDF"
                          >
                            <Printer size={14} />
                          </button>
                          <button 
                            onClick={() => handleOpenEditModal(asset)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                            title={isAdmin ? "Edit Aset" : "Lihat Detail"}
                          >
                            <Edit size={14} />
                          </button>
                          {isAdmin && (
                            <button 
                              onClick={() => handleDelete(asset.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                              title="Hapus Aset"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-slate-50/60 border-t border-slate-100">
            <div className="text-xs text-gray-500 font-medium tabular-nums">
              Menampilkan {Math.min(sortedEnriched.length, (currentPage - 1) * itemsPerPage + 1)} - {Math.min(sortedEnriched.length, currentPage * itemsPerPage)} dari {sortedEnriched.length} data
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 text-xs font-semibold bg-white rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs border border-slate-200/70"
              >
                Sebelumnya
              </button>
              <span className="text-xs font-semibold text-gray-700 tabular-nums">
                Halaman {currentPage} dari {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 text-xs font-semibold bg-white rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs border border-slate-200/70"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Asset Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-xs" id="asset-modal">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="p-6 flex justify-between items-center bg-gray-50/50 border-b border-slate-100">
              <h2 className="text-lg font-bold text-gray-900">
                {editingAsset ? (isAdmin ? 'Perbarui Registrasi Aset' : 'Detail Registrasi Aset') : 'Registrasi Aset Tetap Baru'}
              </h2>
              <div className="flex items-center gap-2">
                {editingAsset && (
                  <button
                    type="button"
                    onClick={() => setSummaryAssetToPrint(editingAsset)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <Printer size={14} />
                    <span>Cetak Summary / PDF</span>
                  </button>
                )}
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 text-xl font-bold cursor-pointer p-1 rounded-lg hover:bg-slate-100"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Asset Registration Log Banner */}
              {editingAsset && (
                <div className="p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-2xl flex items-start sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <UserCheck size={16} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          Diregistrasi oleh: <span className="text-blue-700 font-extrabold">{editingAsset.createdByName || editingAsset.createdBy || 'Staf TMII'}</span>
                        </span>
                        {editingAsset.createdBy && editingAsset.createdByName && (
                          <span className="text-[11px] text-slate-500 font-mono">({editingAsset.createdBy})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-600 mt-0.5 font-medium">
                        <Clock size={12} className="text-slate-400" />
                        <span>Waktu Registrasi: {editingAsset.createdAt ? new Date(editingAsset.createdAt).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' }) : 'Tidak tercatat'}</span>
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                    Log Sistem
                  </span>
                </div>
              )}
              <fieldset disabled={editingAsset !== null && !isAdmin} className="space-y-4">
              {/* Auto-Generate Code Assistant Banner */}
              <div className="bg-gradient-to-r from-blue-50 via-indigo-50/50 to-amber-50/50 border border-blue-200/80 rounded-2xl p-4 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                      <Sparkles size={16} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900 tracking-tight">Auto-Generate Kode Aset TMII</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 border border-blue-200">
                          Standar 7 Segmen
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                        Format: <code className="font-mono font-bold text-blue-900 bg-blue-100/70 px-1 py-0.5 rounded">[K1][K2].[K3].[K4][K5].[K6]-[K7]</code> (Otomatis berdasarkan entitas, zona, lokasi, kategori, jenis, dan tahun).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => setIsAutoGenerateCode(!isAutoGenerateCode)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isAutoGenerateCode 
                          ? 'bg-blue-600 text-white shadow-xs' 
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                      }`}
                      title={isAutoGenerateCode ? 'Mode Auto-Generate Aktif' : 'Mode Manual Aktif'}
                    >
                      <SlidersHorizontal size={13} />
                      <span>{isAutoGenerateCode ? 'Auto-Gen: ON' : 'Auto-Gen: OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAutoGenerateCode(true);
                        handleTriggerAutoGenerate();
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 shadow-xs transition-all cursor-pointer flex items-center gap-1"
                      title="Generate Ulang Berdasarkan Form"
                    >
                      <RefreshCw size={13} className="text-blue-600" />
                      <span>Generate Ulang</span>
                    </button>
                  </div>
                </div>

                {/* Real-time Parsed Status / Breakdown */}
                {parsedCurrentFormCode && (
                  <div className="mt-3 pt-3 border-t border-blue-200/60">
                    {parsedCurrentFormCode.isValidFormat ? (
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-emerald-800 flex items-center gap-1">
                            <CheckCircle2 size={13} className="text-emerald-600" />
                            Format Sesuai Aturan:
                          </span>
                          <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-white border border-emerald-300 text-emerald-950 shadow-xs">
                            {parsedCurrentFormCode.rawCode}
                          </span>
                          <span className="text-[10px] text-slate-500">•</span>
                          <span className="text-[11px] text-slate-700 font-semibold">
                            {parsedCurrentFormCode.breakdownSummary}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono text-slate-600">
                          <span className="px-1.5 py-0.5 bg-blue-100/80 rounded text-blue-900 font-bold" title="Kode 1: Kepemilikan">
                            K1: {parsedCurrentFormCode.kode1?.code} ({parsedCurrentFormCode.kode1?.label})
                          </span>
                          <span className="px-1.5 py-0.5 bg-emerald-100/80 rounded text-emerald-900 font-bold" title="Kode 2: Zona Kawasan">
                            K2: {parsedCurrentFormCode.kode2?.code} ({parsedCurrentFormCode.kode2?.label})
                          </span>
                          <span>.</span>
                          <span className="px-1.5 py-0.5 bg-teal-100/80 rounded text-teal-900 font-bold" title="Kode 3: Lokasi Aset">
                            K3: {parsedCurrentFormCode.kode3?.code} ({parsedCurrentFormCode.kode3?.label})
                          </span>
                          <span>.</span>
                          <span className="px-1.5 py-0.5 bg-amber-100/80 rounded text-amber-900 font-bold" title="Kode 4: Kategori Aset">
                            K4: {parsedCurrentFormCode.kode4?.code} ({parsedCurrentFormCode.kode4?.label})
                          </span>
                          <span className="px-1.5 py-0.5 bg-purple-100/80 rounded text-purple-900 font-bold" title="Kode 5: Tipe / Jenis Aset">
                            K5: {parsedCurrentFormCode.kode5?.code} ({parsedCurrentFormCode.kode5?.label})
                          </span>
                          <span>.</span>
                          <span className="px-1.5 py-0.5 bg-rose-100/80 rounded text-rose-900 font-bold" title="Kode 6: Tahun Perolehan">
                            K6: {parsedCurrentFormCode.kode6?.code} ({parsedCurrentFormCode.kode6?.fullYear})
                          </span>
                          <span>-</span>
                          <span className="px-1.5 py-0.5 bg-cyan-100/80 rounded text-cyan-900 font-bold" title="Kode 7: Nomor Registrasi">
                            K7: {parsedCurrentFormCode.kode7?.sequenceStr}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-amber-800">
                        <div className="flex items-center gap-1.5">
                          <AlertCircle size={14} className="text-amber-600 shrink-0" />
                          <span>Kode aset saat ini menggunakan format kustom / non-standar.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAutoGenerateCode(true);
                            handleTriggerAutoGenerate();
                          }}
                          className="text-[11px] font-bold text-blue-700 hover:underline shrink-0 cursor-pointer"
                        >
                          Terapkan Standar TMII
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Kode Aset *
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {isAutoGenerateCode ? '(Auto-Sync Aktif)' : '(Manual)'}
                    </span>
                  </div>
                  <input 
                    type="text" 
                    required
                    value={formCode}
                    onChange={e => {
                      setFormCode(e.target.value);
                      if (isAutoGenerateCode) {
                        setIsAutoGenerateCode(false);
                      }
                    }}
                    placeholder="Contoh: BMN1.03.INF07.26-001"
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm font-mono font-bold text-slate-900 border border-slate-200 focus:ring-2 focus:ring-blue-500/30"
                  />
                  <p className="mt-1 text-[10px] text-slate-500">
                    Bisa diedit manual atau diisi otomatis oleh generator standar TMII.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nama Barang *</label>
                  <input 
                    type="text" 
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="Contoh: Pompa Air Submersible Sektor 3"
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                {/* Mandatory & Locked Governance Fields */}
                <div className="md:col-span-2 bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-amber-900">
                      Klasifikasi Wajib Aset
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900">
                      Terkunci / Mandatory
                    </span>
                  </div>
                  {formError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                      <AlertTriangle size={14} className="shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                        Status Portofolio (PER-51) *
                      </label>
                      <select
                        required
                        value={formPortfolioStatus}
                        onChange={e => setFormPortfolioStatus(e.target.value as Per51PortfolioCode)}
                        className="w-full p-2.5 bg-white rounded-xl focus:outline-none text-sm border border-amber-200 font-semibold text-slate-900 cursor-pointer"
                      >
                        <option value="" disabled>-- Pilih Status Portofolio --</option>
                        {PER51_PORTFOLIO_STATUSES.map(meta => (
                          <option key={meta.code} value={meta.code}>
                            {meta.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                        Kelas Aset (PER-51 Pasal 5) *
                      </label>
                      <select
                        required
                        value={formAssetClassPer51}
                        onChange={e => setFormAssetClassPer51(e.target.value as Per51AssetClass)}
                        className="w-full p-2.5 bg-white rounded-xl focus:outline-none text-sm border border-amber-200 font-semibold text-slate-900 cursor-pointer"
                      >
                        <option value="" disabled>-- Pilih Kelas Aset Baku --</option>
                        {PER51_ASSET_CLASSES.map(cls => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Klasifikasi Aset / LVA *</label>
                  <select 
                    value={formClassification}
                    onChange={e => {
                      const val = e.target.value;
                      setFormClassification(val);
                      if (val === 'LVA') {
                        setIsCustomOwnership(false);
                        setFormOwnership('Low Value Assets');
                      } else if (val === 'Aset' && formOwnership === 'Low Value Assets') {
                        setFormOwnership('Barang Milik Negara');
                      }
                    }}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100 font-semibold text-gray-800"
                  >
                    <option value="Aset">Aset (Fixed Asset)</option>
                    <option value="LVA">LVA (Low Value Asset)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Merk / Tipe</label>
                  <input 
                    type="text" 
                    value={formBrand}
                    onChange={e => setFormBrand(e.target.value)}
                    placeholder="Contoh: Ebara 50 DL"
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Kepemilikan (Kode 1) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCustomOwnership(!isCustomOwnership)}
                      className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      {isCustomOwnership ? 'Pilih Opsi Standar' : 'Ketik Manual'}
                    </button>
                  </div>
                  {!isCustomOwnership ? (
                    <select
                      value={formOwnership}
                      onChange={e => {
                        const val = e.target.value;
                        if (val === '__custom__') {
                          setIsCustomOwnership(true);
                          setFormOwnership('');
                        } else {
                          setFormOwnership(val);
                          if (val === 'Low Value Assets') {
                            setFormClassification('LVA');
                          } else if (formClassification === 'LVA' && val !== 'Low Value Assets') {
                            setFormClassification('Aset');
                          }
                        }
                      }}
                      className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm font-semibold text-slate-900 border border-slate-200 cursor-pointer"
                    >
                      <option value="">-- Pilih Entitas Kepemilikan (Standar TMII) --</option>
                      {ASSET_OWNERSHIP_RULES.map(own => (
                        <option key={own.code} value={own.name}>
                          [{own.code}] {own.name}
                        </option>
                      ))}
                      <option value="__custom__">+ Ketik Entitas Manual Lainnya</option>
                    </select>
                  ) : (
                    <input 
                      type="text" 
                      value={formOwnership}
                      onChange={e => setFormOwnership(e.target.value)}
                      placeholder="Contoh: PT. Taman Wisata Candi / Milik Sendiri"
                      className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-200"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Lokasi Penempatan * <span className="normal-case font-normal text-[11px] text-amber-800">(Terintegrasi Kode 3)</span>
                  </label>
                  <LocationAutoComplete
                    value={formLocation}
                    onChange={(val, matched) => {
                      setFormLocation(val);
                      if (matched) {
                        setFormArea(matched.region);
                        const rooms = getLocationRoomDetails(matched);
                        if (rooms.length > 0 && !rooms.some(r => r.name.toLowerCase() === formRoom.trim().toLowerCase())) {
                          setFormRoom('');
                        }
                      }
                    }}
                    locations={configuredLocations}
                    placeholder="Ketik atau pilih nama lokasi penempatan..."
                    required
                  />
                  <p className="mt-1 text-[11px] text-gray-500">
                    Terhubung ke segmen Kode 3 (01-40) di bawah Zona Kawasan (Kode 2).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Wilayah / Zona * <span className="normal-case font-normal text-[11px] text-emerald-700">(Terintegrasi Kode 2)</span>
                  </label>
                  <select 
                    value={formArea}
                    onChange={e => setFormArea(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-200 font-semibold text-slate-800 cursor-pointer"
                  >
                    <option value="">-- Pilih Wilayah Zona --</option>
                    <option value="Wilayah Barat">Wilayah Barat (Kode 1)</option>
                    <option value="Wilayah Pusat">Wilayah Pusat (Kode 2)</option>
                    <option value="Wilayah Selatan">Wilayah Selatan (Kode 3)</option>
                    <option value="Wilayah Timur">Wilayah Timur (Kode 4)</option>
                    <option value="Wilayah Utara">Wilayah Utara (Kode 5)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Detail Ruangan <span className="normal-case font-normal text-[11px] text-slate-400">(Opsional)</span>
                  </label>
                  <input 
                    type="text"
                    value={formRoom}
                    onChange={e => setFormRoom(e.target.value)}
                    placeholder="Pilih atau ketik ruangan (mis: Ruang Server, Lobby)..."
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-200"
                  />
                  {matchedFormRooms.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {matchedFormRooms.map(rm => {
                        const isSelected = formRoom.trim().toLowerCase() === rm.name.toLowerCase();
                        return (
                          <button
                            key={rm.id}
                            type="button"
                            onClick={() => setFormRoom(isSelected ? '' : rm.name)}
                            title={[rm.name, rm.floorOrArea, rm.code, rm.description].filter(Boolean).join(' • ')}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-indigo-50/70 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                            }`}
                          >
                            <span>{rm.name}</span>
                            {rm.floorOrArea && (
                              <span className={`text-[9px] font-semibold ${isSelected ? 'text-indigo-100' : 'text-sky-700'}`}>
                                • {rm.floorOrArea}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <p className="mt-1 text-[10px] text-slate-500">
                    Jika diisi, titik ruangan ini akan ditampilkan di label QR tagging aset.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Kategori Aset <span className="normal-case font-normal text-[11px] text-amber-800">(Terintegrasi Kode 4)</span>
                  </label>
                  <select 
                    value={formCategory}
                    onChange={e => {
                      const newCat = e.target.value;
                      setFormCategory(newCat);
                      const catObj = activeCategoriesList.find(c => c.category === newCat);
                      if (catObj && catObj.types.length > 0) {
                        if (!catObj.types.includes(formType)) {
                          setFormType(catObj.types[0]);
                        }
                      }
                      // Jika kategori tanah dipilih, otomatis set parameter depresiasi ke 'Tidak Disusutkan'
                      if (newCat.toLowerCase().includes('tanah')) {
                        setFormDepreciationMethod('Tidak Disusutkan');
                        setFormTaxGroup('tanah_non_depresiasi');
                        setFormUsefulLife('Tidak Disusutkan');
                        setFormSalvageValue(0);
                      }
                    }}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm font-semibold text-slate-900 border border-slate-200 cursor-pointer"
                  >
                    <option value="">-- Pilih Kategori Aset --</option>
                    {activeCategoriesList.map(cat => {
                      const matchedRule = ASSET_CATEGORY_RULES.find(r => r.name.toLowerCase() === cat.category.toLowerCase() || cat.category.toLowerCase().includes(r.name.toLowerCase()));
                      const codeBadge = matchedRule ? `[${matchedRule.code}] ` : '';
                      return (
                        <option key={cat.id || cat.category} value={cat.category}>
                          {codeBadge}{cat.category}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Jenis Aset <span className="normal-case font-normal text-[11px] text-purple-800">(Terintegrasi Kode 5)</span>
                  </label>
                  <select 
                    value={formType}
                    onChange={e => {
                      const selectedT = e.target.value;
                      setFormType(selectedT);
                      if (!formCategory && selectedT) {
                        const parentCat = activeCategoriesList.find(c => c.types.includes(selectedT));
                        if (parentCat) {
                          setFormCategory(parentCat.category);
                        }
                      }
                    }}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm font-semibold text-slate-900 border border-slate-200 cursor-pointer"
                  >
                    <option value="">-- Pilih Jenis Aset --</option>
                    {formCategory ? (
                      (activeCategoriesList.find(c => c.category === formCategory)?.types || []).map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))
                    ) : (
                      activeCategoriesList.map(cat => (
                        <optgroup key={cat.id || cat.category} label={`=== ${cat.category} ===`}>
                          {cat.types.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </optgroup>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Tanggal Perolehan <span className="normal-case font-normal text-[11px] text-rose-800">(Tahun = Kode 6)</span>
                  </label>
                  <input 
                    type="date" 
                    value={formAcquisitionDate}
                    onChange={e => setFormAcquisitionDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nilai Perolehan (IDR)</label>
                  <input 
                    type="number" 
                    value={formAcquisitionCost}
                    onChange={e => setFormAcquisitionCost(Number(e.target.value))}
                    placeholder="Nilai perolehan barang"
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                {/* Depreciation & Useful Life Section */}
                <div className="sm:col-span-2 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calculator size={16} className="text-emerald-700" />
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                        Parameter Depresiasi & Masa Manfaat
                      </span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 bg-emerald-200/60 text-emerald-800 rounded-full font-semibold">
                      PSAK 16
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    {/* Pilihan Metode Depresiasi */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        Metode Depresiasi
                      </label>
                      <select
                        value={formDepreciationMethod}
                        onChange={e => {
                          const val = e.target.value as 'Garis Lurus' | 'Saldo Menurun' | 'Tidak Disusutkan';
                          setFormDepreciationMethod(val);
                          if (val === 'Tidak Disusutkan') {
                            setFormTaxGroup('tanah_non_depresiasi');
                            setFormUsefulLife('Tidak Disusutkan');
                            setFormSalvageValue(0);
                          } else if (formTaxGroup === 'tanah_non_depresiasi') {
                            setFormTaxGroup('kelompok_1');
                            setFormUsefulLife('4 Tahun');
                          }
                        }}
                        className="w-full p-2 bg-white rounded-xl text-xs font-semibold border border-emerald-200 focus:outline-none cursor-pointer"
                      >
                        <option value="Garis Lurus">Garis Lurus (Straight-Line)</option>
                        <option value="Tidak Disusutkan">🌱 Tidak Disusutkan (Tanah)</option>
                        <option value="Saldo Menurun">Saldo Menurun (Declining)</option>
                      </select>
                    </div>

                    {/* Golongan / Kelompok Pajak */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        Golongan / Kelompok Pajak
                      </label>
                      <select
                        value={formTaxGroup}
                        onChange={e => {
                          const val = e.target.value;
                          setFormTaxGroup(val);
                          if (val === 'tanah_non_depresiasi') {
                            setFormDepreciationMethod('Tidak Disusutkan');
                            setFormUsefulLife('Tidak Disusutkan');
                            setFormSalvageValue(0);
                          } else {
                            const grp = TAX_DEPRECIATION_GROUPS.find(g => g.id === val);
                            if (grp) {
                              setFormUsefulLife(`${grp.years} Tahun`);
                              if (formDepreciationMethod === 'Tidak Disusutkan') {
                                setFormDepreciationMethod('Garis Lurus');
                              }
                            }
                          }
                        }}
                        className="w-full p-2 bg-white rounded-xl text-xs font-semibold border border-emerald-200 focus:outline-none cursor-pointer"
                      >
                        <option value="">-- Pilih Golongan Standar --</option>
                        {TAX_DEPRECIATION_GROUPS.map(grp => (
                          <option key={grp.id} value={grp.id}>
                            {grp.name} {grp.ratePercent > 0 ? `(${grp.ratePercent}%/thn)` : '(0%)'}
                          </option>
                        ))}
                        <option value="custom">Kustom (Input Bebas)</option>
                      </select>
                    </div>

                    {/* Masa Manfaat */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        Masa Manfaat
                      </label>
                      <input 
                        type="text" 
                        value={formUsefulLife}
                        onChange={e => setFormUsefulLife(e.target.value)}
                        disabled={formDepreciationMethod === 'Tidak Disusutkan'}
                        placeholder={formDepreciationMethod === 'Tidak Disusutkan' ? 'Masa Tak Terbatas (Tanah)' : 'Contoh: 5 Tahun / 48 Bulan'}
                        className={`w-full p-2 rounded-xl text-xs font-semibold border border-emerald-200 focus:outline-none ${
                          formDepreciationMethod === 'Tidak Disusutkan' 
                            ? 'bg-emerald-50/60 text-emerald-800 font-bold cursor-not-allowed' 
                            : 'bg-white text-slate-900'
                        }`}
                      />
                    </div>

                    {/* Nilai Residu */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                        Nilai Residu (IDR)
                      </label>
                      <input 
                        type="number" 
                        value={formSalvageValue}
                        onChange={e => setFormSalvageValue(Number(e.target.value))}
                        disabled={formDepreciationMethod === 'Tidak Disusutkan'}
                        placeholder={formDepreciationMethod === 'Tidak Disusutkan' ? '0 (Tanpa Residu)' : '0 (Bila habis tersusut)'}
                        className={`w-full p-2 rounded-xl text-xs font-semibold border border-emerald-200 focus:outline-none ${
                          formDepreciationMethod === 'Tidak Disusutkan' 
                            ? 'bg-emerald-50/60 text-emerald-800 font-bold cursor-not-allowed' 
                            : 'bg-white text-slate-900'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Live Interactive Depreciation Preview */}
                  {Number(formAcquisitionCost) > 0 && (
                    <div className="text-xs">
                      {formDepreciationMethod === 'Tidak Disusutkan' || formTaxGroup === 'tanah_non_depresiasi' || formUsefulLife.toLowerCase().includes('tidak disusutkan') ? (
                        <div className="bg-emerald-100/80 p-3 rounded-xl border border-emerald-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl">🌱</span>
                            <div>
                              <div className="flex items-center gap-2">
                                <strong className="text-emerald-950 font-bold">Aset Tanah (Tidak Disusutkan) — PSAK 16</strong>
                                <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 text-[10px] font-extrabold rounded-md">
                                  Non-Depreciable
                                </span>
                              </div>
                              <p className="text-emerald-800 text-[11px] mt-0.5">
                                Tanah memiliki masa manfaat tidak terbatas. Beban depresiasi per bulan: <strong className="text-emerald-950">Rp 0</strong>. Nilai buku di neraca tetap 100% utuh sebesar <strong className="text-emerald-950">{formatRupiah(Number(formAcquisitionCost) || 0)}</strong>.
                              </p>
                            </div>
                          </div>
                          <div className="text-left sm:text-right shrink-0">
                            <span className="inline-block text-[10px] uppercase tracking-wider font-extrabold px-2 py-1 bg-emerald-200 text-emerald-900 rounded-lg">
                              Masa Manfaat Tak Terbatas
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white/80 backdrop-blur-xs p-3 rounded-xl border border-emerald-200/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          {(() => {
                            const cost = Number(formAcquisitionCost) || 0;
                            const salvage = Number(formSalvageValue) || 0;
                            const base = Math.max(0, cost - salvage);
                            const parsed = parseUsefulLife(formUsefulLife, formDepreciationMethod);
                            const monthly = Math.round(base / Math.max(1, parsed.months));
                            const annual = Math.round(monthly * 12);
                            return (
                              <>
                                <div className="flex items-center gap-2">
                                  <Sparkles size={14} className="text-emerald-600 shrink-0" />
                                  <div>
                                    <span className="text-slate-500">Estimasi Beban Depresiasi:</span>{' '}
                                    <strong className="text-amber-700 font-bold">{formatRupiah(monthly)} / bln</strong>{' '}
                                    <span className="text-slate-400">({formatRupiah(annual)} / thn)</span>
                                  </div>
                                </div>
                                <div className="text-[11px] text-emerald-800 font-bold">
                                  Masa: {parsed.months} Periode Bulan ({parsed.years} Thn) • {formDepreciationMethod}
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Kondisi Aset</label>
                  <select 
                    value={formCondition}
                    onChange={e => setFormCondition(e.target.value as FixedAsset['condition'])}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  >
                    <option value="Baik">Baik</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                    <option value="Demolished">Demolished</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Status Operasional</label>
                  <select 
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value as FixedAsset['status'])}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Non-Aktif">Non-Aktif</option>
                    <option value="Diperbaiki">Diperbaiki</option>
                    <option value="Dihapuskan">Dihapuskan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">PIC / User Penanggung Jawab</label>
                  <input
                    type="text"
                    value={formPicUser}
                    onChange={e => setFormPicUser(e.target.value)}
                    placeholder="Contoh: Unit Operasional / Nama PIC"
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Tahap Disposal / Penghapusbukuan</label>
                  <select
                    value={formDisposalStage}
                    onChange={e => setFormDisposalStage(e.target.value as Per51DisposalStage | '')}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100 cursor-pointer"
                  >
                    <option value="">-- Bukan Dalam Proses Disposal --</option>
                    {PER51_DISPOSAL_STAGES.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                {formPortfolioStatus === 'D' && (
                  <div>
                    <label className="block text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">
                      Tanggal Mulai Idle (Status D)
                    </label>
                    <input
                      type="date"
                      value={formIdleSince}
                      onChange={e => setFormIdleSince(e.target.value)}
                      className="w-full p-2.5 bg-amber-50/70 rounded-xl focus:outline-none text-sm border border-amber-200"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2 pt-4">
                  <input
                    id="form-is-tagged"
                    type="checkbox"
                    checked={formIsTagged}
                    onChange={e => setFormIsTagged(e.target.checked)}
                    className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                  />
                  <label htmlFor="form-is-tagged" className="text-xs font-semibold text-gray-700 cursor-pointer">
                    Sudah Ter-tag QR Fisik di Lapangan
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Foto Aset (Link/URL)</label>
                  <input 
                    type="text" 
                    value={formPhotoUrl}
                    onChange={e => setFormPhotoUrl(e.target.value)}
                    placeholder="Contoh: https://domain.com/foto.jpg"
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Pemeliharaan Terakhir (Manual)
                  </label>
                  <input 
                    type="date" 
                    value={formLastMaintenance}
                    onChange={e => handleLastMaintenanceChange(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                    Pemeliharaan Berikutnya (Otomatis +6 Bln)
                  </label>
                  <input 
                    type="date" 
                    value={formNextMaintenance}
                    onChange={e => setFormNextMaintenance(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Catatan Keterangan</label>
                  <textarea 
                    rows={2}
                    value={formNotes}
                    onChange={e => setFormNotes(e.target.value)}
                    placeholder="Keterangan spesifikasi tambahan, nomor seri, dll..."
                    className="w-full p-2.5 bg-slate-50 rounded-xl focus:outline-none text-sm border border-slate-100"
                  />
                </div>

                {/* Upload Section to Google Drive */}
                <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <Paperclip size={18} style={{ color: theme.primaryColor }} />
                    <span>Lampiran Dokumen / Google Drive</span>
                  </div>

                  {/* Opsi A: Upload File (Memerlukan Login) */}
                  <div className="bg-white p-3.5 rounded-lg border border-slate-100 space-y-2">
                    <span className="text-xs font-bold text-gray-700 block uppercase tracking-wider">Opsi A: Unggah Otomatis dari Perangkat</span>
                    {googleAccessToken ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 flex-wrap">
                          <button 
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadingFile}
                            className="inline-flex items-center gap-2 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                            style={{ backgroundColor: theme.primaryColor }}
                          >
                            {uploadingFile ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                            <span>{uploadingFile ? 'Mengunggah...' : 'Pilih & Unggah File'}</span>
                          </button>
                          <input 
                            type="file" 
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            className="hidden" 
                          />
                          <span className="text-xs text-gray-500">File akan terupload ke Google Drive Anda secara otomatis</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50/60 p-2.5 rounded-lg">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>Masuk dengan Google (di header halaman) untuk mengaktifkan fitur unggah otomatis dari perangkat.</span>
                      </div>
                    )}
                  </div>

                  {/* Opsi B: Sisipkan Link Google Drive Secara Manual */}
                  <div className="bg-white p-3.5 rounded-lg border border-slate-100 space-y-3">
                    <span className="text-xs font-bold text-gray-700 block uppercase tracking-wider">Opsi B: Sisipkan Tautan Google Drive Secara Manual</span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">URL / Tautan Google Drive</label>
                        <input 
                          type="text" 
                          value={manualDriveUrl}
                          onChange={e => {
                            const val = e.target.value;
                            setManualDriveUrl(val);
                            if (val && !manualDriveName) {
                              setManualDriveName('Lampiran Dokumen Google Drive');
                            }
                          }}
                          placeholder="Tempel link share Google Drive di sini..."
                          className="w-full p-2 bg-slate-50 rounded-lg text-xs focus:outline-none border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Nama Tautan / Judul Dokumen</label>
                        <input 
                          type="text" 
                          value={manualDriveName}
                          onChange={e => setManualDriveName(e.target.value)}
                          placeholder="Contoh: Dokumen Spesifikasi Pompa Air"
                          className="w-full p-2 bg-slate-50 rounded-lg text-xs focus:outline-none border border-slate-200"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tampilan Lampiran Terpilih */}
                  {(manualDriveUrl || driveFile) && (
                    <div className="bg-emerald-50 p-2.5 rounded-lg flex items-center justify-between">
                      <div className="flex items-center gap-2 overflow-hidden mr-2">
                        <ExternalLink size={16} className="text-emerald-600 shrink-0" />
                        <span className="text-xs font-semibold text-emerald-800 truncate" title={manualDriveName || driveFile?.name}>
                          {manualDriveName || driveFile?.name || 'Tautan Google Drive Terpasang'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <a 
                          href={manualDriveUrl || driveFile?.url} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
                        >
                          <span>Buka</span>
                          <ExternalLink size={12} />
                        </a>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setDriveFile(null);
                              setManualDriveUrl('');
                              setManualDriveName('');
                            }}
                            className="text-xs font-bold text-red-600 hover:text-red-800 hover:underline flex items-center gap-1 cursor-pointer bg-transparent border-none p-0"
                            title="Hapus Lampiran"
                          >
                            <span>Hapus</span>
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* INTEGRATED DATA FOR DETAIL VIEW: Total Biaya Maintenance & Riwayat Mutasi */}
              {editingAsset && (
                <div className="space-y-4 pt-4 border-t border-slate-200">
                  {/* Total Biaya Maintenance Summary */}
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <Wrench size={18} className="text-emerald-700 shrink-0" />
                        <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                          Total Biaya Pemeliharaan & Maintenance
                        </h4>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                        {(maintenanceSummaryMap[editingAsset.id] || maintenanceSummaryMap[editingAsset.code])?.count || 0} Kali Maintenance
                      </span>
                    </div>

                    <div className="text-2xl font-black text-emerald-800 tracking-tight">
                      Rp {((maintenanceSummaryMap[editingAsset.id] || maintenanceSummaryMap[editingAsset.code])?.totalCost || 0).toLocaleString('id-ID')}
                    </div>
                    <p className="text-[11px] text-emerald-700 mt-1">
                      *Data biaya terintegrasi otomatis dari menu Pemeliharaan / Maintenance.
                    </p>

                    {/* Maintenance Logs Sub-table */}
                    {((maintenanceSummaryMap[editingAsset.id] || maintenanceSummaryMap[editingAsset.code])?.items?.length || 0) > 0 ? (
                      <div className="mt-3 bg-white rounded-lg border border-emerald-100 overflow-hidden">
                        <div className="px-3 py-1.5 bg-emerald-100/60 text-[10px] font-bold text-emerald-900 uppercase tracking-wider flex justify-between">
                          <span>Riwayat Servis</span>
                          <span>Biaya & Status</span>
                        </div>
                        <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                          {(maintenanceSummaryMap[editingAsset.id] || maintenanceSummaryMap[editingAsset.code])?.items.map((m, idx) => (
                            <div key={m.id || idx} className="p-2.5 text-xs flex justify-between items-start gap-2 hover:bg-slate-50">
                              <div>
                                <div className="font-semibold text-slate-800">{m.description}</div>
                                <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                                  <span>{m.maintenanceDate}</span>
                                  {m.vendorTechnician && <span>• {m.vendorTechnician}</span>}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-bold text-emerald-700">Rp {(Number(m.cost) || 0).toLocaleString('id-ID')}</div>
                                <span className={`inline-block text-[9px] font-bold px-1.5 py-0.2 rounded ${
                                  m.status === 'Selesai' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {m.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-slate-500 italic bg-white/70 p-2.5 rounded-lg border border-emerald-100/80 text-center">
                        Belum ada catatan biaya maintenance yang terdaftar untuk aset ini.
                      </div>
                    )}
                  </div>

                  {/* Riwayat Mutasi / Pemindahan BAST */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <History size={18} className="text-blue-700 shrink-0" />
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Riwayat Pemindahan / Mutasi Aset (BAST)
                        </h4>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-full">
                        {((mutationSummaryMap[editingAsset.id] || mutationSummaryMap[editingAsset.code])?.length || 0)} Mutasi
                      </span>
                    </div>

                    {((mutationSummaryMap[editingAsset.id] || mutationSummaryMap[editingAsset.code])?.length || 0) > 0 ? (
                      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
                        {(mutationSummaryMap[editingAsset.id] || mutationSummaryMap[editingAsset.code])?.map((t, idx) => (
                          <div key={t.id || idx} className="p-3 text-xs space-y-1 hover:bg-slate-50">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-blue-700">{t.documentNo}</span>
                              <span className="text-[10px] text-slate-500">{t.transferDate}</span>
                            </div>
                            <div className="flex items-center gap-1.5 font-medium text-slate-800">
                              <span>{t.originLocation || 'Lokasi Awal'}</span>
                              <ArrowRight size={12} className="text-slate-400 shrink-0" />
                              <span className="font-bold text-emerald-700">{t.destinationLocation}</span>
                            </div>
                            {t.reason && (
                              <p className="text-[11px] text-slate-600 bg-slate-50 p-1.5 rounded mt-1">
                                Alasan: {t.reason}
                              </p>
                            )}
                            <div className="text-[10px] text-slate-400 flex justify-between pt-1">
                              <span>Pengirim: {t.senderName || '-'}</span>
                              <span>Penerima: {t.receiverName || '-'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 italic bg-white p-2.5 rounded-lg border border-slate-200 text-center">
                        Aset belum pernah mengalami riwayat pemindahan / mutasi lokasi.
                      </div>
                    )}
                  </div>
                </div>
              )}

              </fieldset>

              {/* Footer */}
              <div className="pt-4 flex justify-between items-center gap-3">
                {editingAsset && (
                  <button
                    type="button"
                    onClick={() => setSummaryAssetToPrint(editingAsset)}
                    className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl text-xs flex items-center gap-2 border border-emerald-200 transition-colors cursor-pointer"
                  >
                    <Printer size={15} />
                    <span>Cetak Summary & History PDF</span>
                  </button>
                )}
                <div className="flex justify-end gap-3 ml-auto">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer"
                  >
                    {(!editingAsset || isAdmin) ? 'Batal' : 'Tutup'}
                  </button>
                  {(!editingAsset || isAdmin) && (
                    <button 
                      type="submit"
                      className="px-5 py-2 text-white font-semibold rounded-xl text-sm shadow-md transition-colors cursor-pointer"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      {editingAsset ? 'Simpan Perubahan' : 'Registrasi Aset'}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* PRINT / MANAGEMENT SUMMARY ASSET MODAL */}
      {summaryAssetToPrint && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto backdrop-blur-xs no-print-bg">
          {/* Print Style Injector */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #printable-asset-summary-sheet, #printable-asset-summary-sheet * {
                visibility: visible !important;
              }
              #printable-asset-summary-sheet {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                margin: 0 !important;
                padding: 15mm !important;
                background: white !important;
                box-shadow: none !important;
              }
              .no-print {
                display: none !important;
              }
            }
          `}</style>

          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[95vh] flex flex-col my-auto">
            {/* Modal Top Action Header */}
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center shrink-0 no-print">
              <div className="flex items-center gap-2">
                <FileCheck className="text-emerald-400" size={20} />
                <h3 className="font-bold text-sm sm:text-base">Pratinjau Summary Aset - Management Report</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    window.focus();
                    setTimeout(() => window.print(), 100);
                  }}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Printer size={14} />
                  <span>Cetak / Save as PDF (Print)</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const elem = document.getElementById('printable-asset-summary-sheet');
                    if (!elem) return;
                    try {
                      setIsGeneratingPDF(true);

                      const oklchToRgbString = (oklchStr: string): string => {
                        if (!oklchStr || typeof oklchStr !== 'string' || !oklchStr.includes('oklch')) {
                          return oklchStr;
                        }
                        return oklchStr.replace(/oklch\(\s*([\d.%]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.%]+))?\s*\)/gi, (match, lRaw, cRaw, hRaw, aRaw) => {
                          let l = lRaw.endsWith('%') ? parseFloat(lRaw) / 100 : parseFloat(lRaw);
                          let c = parseFloat(cRaw);
                          let h = parseFloat(hRaw);
                          let alpha = aRaw ? (aRaw.endsWith('%') ? parseFloat(aRaw) / 100 : parseFloat(aRaw)) : 1;

                          const hRad = (h * Math.PI) / 180;
                          const aLab = c * Math.cos(hRad);
                          const bLab = c * Math.sin(hRad);

                          const l_ = l + 0.3963377774 * aLab + 0.2158037573 * bLab;
                          const m_ = l - 0.1055613458 * aLab - 0.0638541728 * bLab;
                          const s_ = l - 0.0894841775 * aLab - 1.2914855480 * bLab;

                          const l3 = l_ * l_ * l_;
                          const m3 = m_ * m_ * m_;
                          const s3 = s_ * s_ * s_;

                          let rLinear = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
                          let gLinear = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
                          let bLinear = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

                          const toSrgb = (x: number) => {
                            x = Math.max(0, Math.min(1, x));
                            return Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055) * 255);
                          };

                          const r = toSrgb(rLinear);
                          const g = toSrgb(gLinear);
                          const b = toSrgb(bLinear);

                          if (alpha < 1) {
                            return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
                          }
                          return `rgb(${r}, ${g}, ${b})`;
                        });
                      };

                      const canvas = await html2canvas(elem, {
                        scale: 2,
                        useCORS: true,
                        backgroundColor: '#ffffff',
                        logging: false,
                        onclone: (clonedDoc) => {
                          clonedDoc.querySelectorAll('style').forEach((styleEl) => {
                            if (styleEl.textContent && styleEl.textContent.includes('oklch')) {
                              styleEl.textContent = oklchToRgbString(styleEl.textContent);
                            }
                          });

                          clonedDoc.querySelectorAll('*').forEach((el) => {
                            const htmlEl = el as HTMLElement;
                            if (htmlEl.style && htmlEl.style.cssText && htmlEl.style.cssText.includes('oklch')) {
                              htmlEl.style.cssText = oklchToRgbString(htmlEl.style.cssText);
                            }
                          });
                        }
                      });
                      const imgData = canvas.toDataURL('image/png');
                      const pdf = new jsPDF('p', 'mm', 'a4');
                      const pdfWidth = pdf.internal.pageSize.getWidth();
                      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                      pdf.save(`${summaryAssetToPrint.code}_Summary_Aset.pdf`);
                    } catch (err) {
                      console.error('Error pdf:', err);
                      window.print();
                    } finally {
                      setIsGeneratingPDF(false);
                    }
                  }}
                  disabled={isGeneratingPDF}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingPDF ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>Unduh PDF Langsung</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSummaryAssetToPrint(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                  title="Tutup Pratinjau"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Printable Document Body */}
            <div className="p-6 sm:p-8 overflow-y-auto bg-slate-100 space-y-6">
              <div 
                id="printable-asset-summary-sheet" 
                className="bg-white p-8 sm:p-10 rounded-xl shadow-md max-w-3xl mx-auto space-y-6 border border-slate-200 text-slate-900 font-sans"
              >
                {/* Document Header KOP */}
                <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-start gap-4">
                  <div className="flex items-center gap-3">
                    <TmiiLogo className="w-14 h-14 shrink-0" />
                    <div>
                      <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-wider">
                        PT Bhumi Visatanda Indonesia
                      </h1>
                      <h2 className="text-xs sm:text-sm font-bold text-slate-700 tracking-wide mt-0.5">
                        Taman Mini Indonesia Indah
                      </h2>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Jl. Raya Taman Mini Indonesia Indah, Jakarta Timur 13560 | Website: tmii.co.id
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-mono font-bold text-slate-500">NO. DOKUMEN:</div>
                    <div className="text-xs font-mono font-bold text-slate-900">TMII/SUMMARY/{summaryAssetToPrint.code}</div>
                    <div className="text-[10px] text-slate-500 mt-1">Tanggal Cetak: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
                  </div>
                </div>

                {/* Document Title Banner */}
                <div className="text-center py-2 bg-slate-900 text-white rounded-lg">
                  <h2 className="text-sm font-black uppercase tracking-widest">
                    LEMBAR SUMMARY REGISTRASI & RIWAYAT ASET TETAP
                  </h2>
                </div>

                {/* Section 1: Detail Spesifikasi & Registrasi */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                    I. IDENTITAS & SPESIFIKASI ASET
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Kode Aset</span>
                      <span className="font-mono font-black text-blue-700 text-sm">{summaryAssetToPrint.code}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Nama Barang</span>
                      <span className="font-bold text-slate-900">{summaryAssetToPrint.name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Klasifikasi</span>
                      <span className="font-bold text-purple-700">{summaryAssetToPrint.classification || 'Aset Tetap'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Merk / Tipe</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.brand || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Kepemilikan</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.ownership || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Kondisi / Status</span>
                      <span className="font-bold text-slate-900">{summaryAssetToPrint.condition} ({summaryAssetToPrint.status})</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Wilayah / Area</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.area || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Lokasi Penempatan</span>
                      <span className="font-bold text-emerald-800">{summaryAssetToPrint.location}</span>
                      {summaryAssetToPrint.room && (
                        <span className="block text-[11px] font-semibold text-indigo-700 mt-0.5">
                          Ruangan: {summaryAssetToPrint.room}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Kategori / Jenis</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.category || '-'} / {summaryAssetToPrint.type || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Tanggal Perolehan</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.acquisitionDate || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Masa Manfaat</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.usefulLife || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Terakhir Servis</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.lastMaintenance || '-'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Petugas Registrasi</span>
                      <span className="font-bold text-blue-700">{summaryAssetToPrint.createdByName || summaryAssetToPrint.createdBy || 'Staf TMII'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block uppercase">Waktu Registrasi</span>
                      <span className="font-medium text-slate-800">{summaryAssetToPrint.createdAt ? new Date(summaryAssetToPrint.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-'}</span>
                    </div>
                  </div>
                </div>

                {/* Section 2: Ringkasan Nilai Keuangan Aset */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                    II. RINGKASAN NILAI KEUANGAN & PEMELIHARAAN
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">Harga Perolehan Awal</div>
                      <div className="text-base font-black text-slate-800 mt-1">
                        Rp {(Number(summaryAssetToPrint.acquisitionCost) || 0).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                      <div className="text-[10px] font-bold text-emerald-800 uppercase">Total Biaya Maintenance</div>
                      <div className="text-base font-black text-emerald-800 mt-1">
                        Rp {((maintenanceSummaryMap[summaryAssetToPrint.id] || maintenanceSummaryMap[summaryAssetToPrint.code])?.totalCost || 0).toLocaleString('id-ID')}
                      </div>
                      <div className="text-[9px] text-emerald-700 mt-0.5">
                        Frekuensi: {(maintenanceSummaryMap[summaryAssetToPrint.id] || maintenanceSummaryMap[summaryAssetToPrint.code])?.count || 0} kali
                      </div>
                    </div>
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                      <div className="text-[10px] font-bold text-blue-800 uppercase">Total Akumulasi Investasi</div>
                      <div className="text-base font-black text-blue-900 mt-1">
                        Rp {((Number(summaryAssetToPrint.acquisitionCost) || 0) + ((maintenanceSummaryMap[summaryAssetToPrint.id] || maintenanceSummaryMap[summaryAssetToPrint.code])?.totalCost || 0)).toLocaleString('id-ID')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Detail Riwayat Pemeliharaan & Maintenance */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                    III. RIWAYAT PEMELIHARAAN & MAINTENANCE
                  </h3>
                  {((maintenanceSummaryMap[summaryAssetToPrint.id] || maintenanceSummaryMap[summaryAssetToPrint.code])?.items?.length || 0) > 0 ? (
                    <table className="w-full text-xs text-left border-collapse border border-slate-200 rounded-lg overflow-hidden">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="p-2 border border-slate-200">Tgl Servis</th>
                          <th className="p-2 border border-slate-200">Deskripsi Pemeliharaan</th>
                          <th className="p-2 border border-slate-200">Teknisi / Vendor</th>
                          <th className="p-2 border border-slate-200 text-right">Biaya (IDR)</th>
                          <th className="p-2 border border-slate-200 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {(maintenanceSummaryMap[summaryAssetToPrint.id] || maintenanceSummaryMap[summaryAssetToPrint.code])?.items.map((m, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2 border border-slate-200 font-medium whitespace-nowrap">{m.maintenanceDate}</td>
                            <td className="p-2 border border-slate-200">{m.description}</td>
                            <td className="p-2 border border-slate-200">{m.vendorTechnician || '-'}</td>
                            <td className="p-2 border border-slate-200 text-right font-bold text-emerald-800">
                              Rp {(Number(m.cost) || 0).toLocaleString('id-ID')}
                            </td>
                            <td className="p-2 border border-slate-200 text-center font-bold">{m.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                      Belum ada riwayat pemeliharaan yang tercatat untuk aset ini.
                    </p>
                  )}
                </div>

                {/* Section 4: Detail Riwayat Mutasi & Pemindahan BAST */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 border-b border-slate-200 pb-1">
                    IV. RIWAYAT MUTASI & PEMINDAHAN LOKASI (BAST)
                  </h3>
                  {((mutationSummaryMap[summaryAssetToPrint.id] || mutationSummaryMap[summaryAssetToPrint.code])?.length || 0) > 0 ? (
                    <table className="w-full text-xs text-left border-collapse border border-slate-200 rounded-lg overflow-hidden">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="p-2 border border-slate-200">No. BAST</th>
                          <th className="p-2 border border-slate-200">Tanggal</th>
                          <th className="p-2 border border-slate-200">Lokasi Asal</th>
                          <th className="p-2 border border-slate-200">Lokasi Tujuan</th>
                          <th className="p-2 border border-slate-200">Penanggung Jawab</th>
                          <th className="p-2 border border-slate-200">Alasan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {(mutationSummaryMap[summaryAssetToPrint.id] || mutationSummaryMap[summaryAssetToPrint.code])?.map((t, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2 border border-slate-200 font-bold text-blue-700 whitespace-nowrap">{t.documentNo}</td>
                            <td className="p-2 border border-slate-200 whitespace-nowrap">{t.transferDate}</td>
                            <td className="p-2 border border-slate-200">{t.originLocation}</td>
                            <td className="p-2 border border-slate-200 font-bold text-emerald-800">{t.destinationLocation}</td>
                            <td className="p-2 border border-slate-200 text-[11px]">{t.senderName} &rarr; {t.receiverName}</td>
                            <td className="p-2 border border-slate-200">{t.reason || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                      Aset ini belum pernah dipindahkan dari posisi registrasi awal.
                    </p>
                  )}
                </div>

                {/* Section 5: Catatan Tambahan */}
                {summaryAssetToPrint.notes && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1 border-b border-slate-200 pb-1">
                      V. CATATAN KETERANGAN
                    </h3>
                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 whitespace-pre-line">
                      {summaryAssetToPrint.notes}
                    </p>
                  </div>
                )}

                {/* Section 6: Lembar Pengesahan / Tanda Tangan */}
                <div className="pt-8 grid grid-cols-3 gap-4 text-center text-xs text-slate-800">
                  <div>
                    <p className="font-semibold text-[11px] text-slate-600">Dibuat Oleh,</p>
                    <p className="text-[10px] text-slate-400 mb-12">Asset Management Officer</p>
                    <p className="font-bold underline uppercase text-slate-900">Petugas Aset TMII</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[11px] text-slate-600">Diperiksa Oleh,</p>
                    <p className="text-[10px] text-slate-400 mb-12">Kepala Divisi Fasilitas & Aset</p>
                    <p className="font-bold underline uppercase text-slate-900">Kadiv Manajemen Aset</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[11px] text-slate-600">Disetujui Oleh,</p>
                    <p className="text-[10px] text-slate-400 mb-12">Direksi / Management TMII</p>
                    <p className="font-bold underline uppercase text-slate-900">Direksi TMII</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Single Asset Depreciation Schedule Modal */}
      {scheduleModalAsset && (
        <AssetDepreciationScheduleModal
          isOpen={Boolean(scheduleModalAsset)}
          onClose={() => setScheduleModalAsset(null)}
          asset={scheduleModalAsset}
          targetYearMonth={new Date().toISOString().slice(0, 7)}
          theme={theme}
        />
      )}

      {/* QR Camera Scanner Modal for Searching Assets */}
      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        onScanResult={(scannedCode) => {
          setSearchTerm(scannedCode);
          setIsQRScannerOpen(false);
        }}
        title="Scan QR Code Aset"
        subtitle="Arahkan kamera HP ke label QR Code aset untuk pencarian otomatis"
      />

      {/* Batch Asset Code Generator & Standardization Modal */}
      <BatchAssetCodeGeneratorModal
        isOpen={isBatchCodeModalOpen}
        onClose={() => setIsBatchCodeModalOpen(false)}
        assets={assets}
        configuredLocations={activeLocationsList}
        configuredCategories={configuredCategories}
        onUpdateAsset={onUpdateAsset}
        theme={theme}
      />
    </div>
  );
}
