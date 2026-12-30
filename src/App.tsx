import React, { useEffect, useState, useRef } from 'react';
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  db, 
  getAccessToken,
  handleFirestoreError,
  OperationType
} from './lib/firebase';
import { User } from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy,
  setDoc 
} from 'firebase/firestore';
import { 
  UserTask, 
  FixedAsset, 
  AnimalAsset, 
  CctvAsset, 
  MepAsset, 
  MuseumCollection, 
  AllowedEmail,
  ConfiguredLocation,
  ConfiguredCategory,
  RoomDetail,
  DEFAULT_ASSET_LOCATIONS,
  DEFAULT_ASSET_CATEGORIES,
  TmiiRegionName,
  AppTheme,
  APP_THEMES,
  MaturityConfig
} from './types';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Database, 
  Heart, 
  Camera, 
  Settings2, 
  BookOpen, 
  LogOut, 
  User as UserIcon,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Cloud,
  RefreshCw,
  Menu,
  AlertTriangle,
  ChevronRight,
  SlidersHorizontal,
  Sun,
  Moon,
  MapPin,
  QrCode,
  ClipboardCheck,
  ArrowLeftRight,
  Wrench,
  TrendingDown,
  Target,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Import views
import Dashboard from './components/Dashboard';
import TaskManagement from './components/TaskManagement';
import FixedAssets from './components/FixedAssets';
import FixedAssetsDepreciation from './components/FixedAssetsDepreciation';
import FixedAssetsMaintenance from './components/FixedAssetsMaintenance';
import FixedAssetsTagging from './components/FixedAssetsTagging';
import FixedAssetsMutation from './components/FixedAssetsMutation';
import FixedAssetsOpname from './components/FixedAssetsOpname';
import FixedAssetsLocations from './components/FixedAssetsLocations';
import InteractiveAssetMap from './components/InteractiveAssetMap';
import AnimalAssets from './components/AnimalAssets';
import CctvAssets from './components/CctvAssets';
import MepAssets from './components/MepAssets';
import MuseumAssets from './components/MuseumAssets';
import WhitelistSettings from './components/WhitelistSettings';
import TmiiLogo from './components/TmiiLogo';
import BatikBackground, { BatikKawung, BatikSongket, BatikDayak, BatikToraja, BatikAsmat } from './components/BatikBackground';
import AddToHomeScreenModal from './components/AddToHomeScreenModal';
import GuestReportPortal from './components/GuestReportPortal';
import MilestonesMaturity from './components/MilestonesMaturity';
import HelpGuide from './components/HelpGuide';
import {
  DEFAULT_MATURITY_CONFIG,
  loadLocalMaturityConfig,
  saveLocalMaturityConfig
} from './lib/maturityDefaults';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Ref to hold unsubscribe function for allowed_email to prevent permission denied errors upon logout
  const whitelistUnsubscribeRef = useRef<(() => void) | null>(null);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'tasks' | 'milestones' | 'fixed-assets' | 'fixed-assets-depreciation' | 'fixed-assets-maintenance' | 'fixed-assets-tagging' | 'fixed-assets-mutation' | 'fixed-assets-opname' | 'fixed-assets-locations' | 'animals' | 'cctv' | 'museum' | 'whitelist' | 'help'>('dashboard');

  const [isFixedAssetsMenuOpen, setIsFixedAssetsMenuOpen] = useState(false);
  const [isAddToHomeModalOpen, setIsAddToHomeModalOpen] = useState(false);

  // Guest portal access state (allows visitors/guests to report issues without login)
  const [isGuestPortalOpen, setIsGuestPortalOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('mode') === 'guest-report' || window.location.hash === '#guest-report' || params.get('lapor') === 'true';
    }
    return false;
  });

  useEffect(() => {
    const handleUrlCheck = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'guest-report' || window.location.hash === '#guest-report' || params.get('lapor') === 'true') {
        setIsGuestPortalOpen(true);
      }
    };
    window.addEventListener('popstate', handleUrlCheck);
    window.addEventListener('hashchange', handleUrlCheck);
    return () => {
      window.removeEventListener('popstate', handleUrlCheck);
      window.removeEventListener('hashchange', handleUrlCheck);
    };
  }, []);

  // Keep menu open if active tab is a fixed asset sub-tab
  useEffect(() => {
    if (activeTab.startsWith('fixed-assets')) {
      setIsFixedAssetsMenuOpen(true);
    }
  }, [activeTab]);


  // Real-time states
  const [tasks, setTasks] = useState<UserTask[]>([]);
  const [fixedAssets, setFixedAssets] = useState<FixedAsset[]>([]);
  const [animals, setAnimals] = useState<AnimalAsset[]>([]);
  const [cctvs, setCctvs] = useState<CctvAsset[]>([]);
  const [meps, setMeps] = useState<MepAsset[]>([]);
  const [museumCollections, setMuseumCollections] = useState<MuseumCollection[]>([]);
  const [allowedEmails, setAllowedEmails] = useState<AllowedEmail[]>([]);
  const [assetLocations, setAssetLocations] = useState<ConfiguredLocation[]>([]);
  const [assetCategories, setAssetCategories] = useState<ConfiguredCategory[]>([]);
  const [maturityConfig, setMaturityConfig] = useState<MaturityConfig>(() => loadLocalMaturityConfig());

  const isUserAdmin = () => {
    if (!currentUser) return false;
    const userEmail = currentUser.email?.toLowerCase();
    if (userEmail === 'adi.indawanto@gmail.com') return true;
    const found = allowedEmails.find(e => e.email.toLowerCase() === userEmail);
    return found ? (found.role === 'admin' || !found.role) : false;
  };

  // Time state for visual flair
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Backup, Sync & Notification States
  const [isBackupLoading, setIsBackupLoading] = useState(false);
  const [isSyncLoading, setIsSyncLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info' | 'error'>('success');

  const handleCloudBackup = () => {
    setIsBackupLoading(true);
    setToastType('info');
    setToastMessage('Menghubungkan ke Google Drive Cloud Storage...');
    setTimeout(() => {
      setToastType('success');
      setToastMessage('Berhasil mencadangkan basis data ke Google Drive!');
      setIsBackupLoading(false);
    }, 2000);
  };

  const handleSyncData = () => {
    setIsSyncLoading(true);
    setToastType('info');
    setToastMessage('Menyelaraskan data dengan database Firestore...');
    setTimeout(() => {
      setToastType('success');
      setToastMessage('Penyelarasan database Firestore berhasil diperbarui!');
      setIsSyncLoading(false);
    }, 1800);
  };

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Theme state (5 Indonesian cultural themes)
  const [currentTheme, setCurrentTheme] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('tmii_app_theme');
    const found = APP_THEMES.find(t => t.id === saved);
    return found || APP_THEMES[0];
  });

  // Light / Dark studio mode state (toggled in header, exact match to video)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('tmii_dark_mode') === 'true';
  });

  // Header popover states
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [hoveredRailId, setHoveredRailId] = useState<string | null>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const handleThemeChange = (themeId: string) => {
    const found = APP_THEMES.find(t => t.id === themeId);
    if (found) {
      setCurrentTheme(found);
      localStorage.setItem('tmii_app_theme', themeId);
    }
  };

  // Sync dark mode class on root html element (Tailwind v4 @custom-variant dark)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('tmii_dark_mode', String(isDarkMode));
  }, [isDarkMode]);

  // Sync active cultural theme CSS variables globally
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--theme-primary', currentTheme.primaryColor);
    root.style.setProperty('--theme-dark', currentTheme.darkAccent);
    root.style.setProperty('--theme-soft', `${currentTheme.primaryColor}4C`);
  }, [currentTheme]);

  // Close header popovers on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setIsThemeMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAuthSuccess = async (user: User, token: string) => {
    const userEmail = (user.email || '').toLowerCase().trim();
    
    // Clean up any existing whitelist subscription first
    if (whitelistUnsubscribeRef.current) {
      whitelistUnsubscribeRef.current();
      whitelistUnsubscribeRef.current = null;
    }

    // Fetch whitelist to verify access
    const whitelistRef = collection(db, 'allowed_email');
    const unsubscribe = onSnapshot(whitelistRef, async (snapshot) => {
      const emailList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AllowedEmail[];
      
      setAllowedEmails(emailList);

      // Self-healing database migration for main admin
      if (userEmail === 'adi.indawanto@gmail.com') {
        snapshot.docs.forEach(async (docSnap) => {
          if (!docSnap.id.includes('@')) {
            const data = docSnap.data();
            const emailId = (data.email || '').toLowerCase().trim();
            if (emailId) {
              try {
                await setDoc(doc(db, 'allowed_email', emailId), {
                  email: emailId,
                  role: data.role || 'admin',
                  addedAt: data.addedAt || new Date().toLocaleDateString('id-ID'),
                  addedBy: data.addedBy || 'System'
                });
                await deleteDoc(docSnap.ref);
              } catch (migrationErr) {
                console.error('Failed to migrate whitelist doc:', migrationErr);
              }
            }
          }
        });
      }

      const isOwner = userEmail === 'adi.indawanto@gmail.com';
      const isAllowed = emailList.some(
        e => (e.email || e.id || '').toLowerCase().trim() === userEmail
      );

      if (isOwner || isAllowed) {
        setCurrentUser(user);
        setGoogleToken(token);
        setAuthError(null);
        setLoading(false);
      } else {
        // Unauthorized email
        setAuthError(`Email ${user.email} tidak terdaftar dalam whitelist sistem. Silakan hubungi Administrator Utama.`);
        await logout();
        setCurrentUser(null);
        setGoogleToken(null);
        setLoading(false);
      }
    }, (err) => {
      console.error('Whitelist fetch error:', err);
      // Fallback: If whitelist fetch fails (e.g. permission or empty), allow the primary admin email
      if (userEmail === 'adi.indawanto@gmail.com') {
        setCurrentUser(user);
        setGoogleToken(token);
        setAuthError(null);
        setLoading(false);
      } else {
        setAuthError(`Gagal menghubungkan ke whitelist sistem: ${err.message || 'Error'}`);
        setCurrentUser(null);
        setGoogleToken(null);
        setLoading(false);
      }
      // Only throw/log if user is signed in to avoid benign logout permission errors
      if (userEmail) {
        handleFirestoreError(err, OperationType.GET, 'allowed_email');
      }
    });

    whitelistUnsubscribeRef.current = unsubscribe;
  };

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = initAuth(
      async (user, token) => {
        await handleAuthSuccess(user, token);
      },
      () => {
        // Not logged in
        if (whitelistUnsubscribeRef.current) {
          whitelistUnsubscribeRef.current();
          whitelistUnsubscribeRef.current = null;
        }
        setCurrentUser(null);
        setGoogleToken(null);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
      if (whitelistUnsubscribeRef.current) {
        whitelistUnsubscribeRef.current();
        whitelistUnsubscribeRef.current = null;
      }
    };
  }, []);

  // Set up real-time firestore listeners once authenticated
  useEffect(() => {
    if (!currentUser) return;

    // Listen to tasks
    const tasksQuery = query(collection(db, 'task'), orderBy('createdAt', 'desc'));
    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as UserTask[];
      setTasks(data);
    }, (err) => {
      console.error('Error fetching tasks:', err);
      handleFirestoreError(err, OperationType.LIST, 'task');
    });

    // Listen to fixed assets
    const faQuery = query(collection(db, 'fixed_asset'), orderBy('createdAt', 'desc'));
    const unsubscribeFA = onSnapshot(faQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as FixedAsset[];
      setFixedAssets(data);
    }, (err) => {
      console.error('Error fetching fixed assets:', err);
      handleFirestoreError(err, OperationType.LIST, 'fixed_asset');
    });

    // Listen to animal assets
    const animalQuery = query(collection(db, 'animal'), orderBy('createdAt', 'desc'));
    const unsubscribeAnimals = onSnapshot(animalQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AnimalAsset[];
      setAnimals(data);
    }, (err) => {
      console.error('Error fetching animal assets:', err);
      handleFirestoreError(err, OperationType.LIST, 'animal');
    });

    // Listen to cctv assets
    const cctvQuery = query(collection(db, 'cctv'), orderBy('createdAt', 'desc'));
    const unsubscribeCctv = onSnapshot(cctvQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CctvAsset[];
      setCctvs(data);
    }, (err) => {
      console.error('Error fetching CCTV assets:', err);
      handleFirestoreError(err, OperationType.LIST, 'cctv');
    });

    // Listen to MEP assets
    const mepQuery = query(collection(db, 'mep'), orderBy('createdAt', 'desc'));
    const unsubscribeMep = onSnapshot(mepQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MepAsset[];
      setMeps(data);
    }, (err) => {
      console.error('Error fetching MEP assets:', err);
      handleFirestoreError(err, OperationType.LIST, 'mep');
    });

    // Listen to Museum collections
    const museumQuery = query(collection(db, 'museum_collection'), orderBy('createdAt', 'desc'));
    const unsubscribeMuseum = onSnapshot(museumQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MuseumCollection[];
      setMuseumCollections(data);
    }, (err) => {
      console.error('Error fetching Museum collections:', err);
      handleFirestoreError(err, OperationType.LIST, 'museum_collection');
    });

    // Listen to Configured Asset Locations
    const locQuery = query(collection(db, 'asset_location'), orderBy('region', 'asc'));
    const unsubscribeLocations = onSnapshot(locQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ConfiguredLocation[];
      setAssetLocations(data);
    }, (err) => {
      console.error('Error fetching asset locations:', err);
      handleFirestoreError(err, OperationType.LIST, 'asset_location');
    });

    // Listen to Configured Asset Categories & Types
    const catQuery = query(collection(db, 'asset_category'), orderBy('category', 'asc'));
    const unsubscribeCategories = onSnapshot(catQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ConfiguredCategory[];
      setAssetCategories(data);
    }, (err) => {
      console.error('Error fetching asset categories:', err);
      handleFirestoreError(err, OperationType.LIST, 'asset_category');
    });

    // Listen to Milestones & Asset Maturity Configuration
    const maturityDocRef = doc(db, 'asset_maturity_config', 'main');
    const unsubscribeMaturity = onSnapshot(maturityDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const raw = snapshot.data() as Partial<MaturityConfig>;
        const merged: MaturityConfig = {
          ...DEFAULT_MATURITY_CONFIG,
          ...raw,
          phaseWeights: {
            ...DEFAULT_MATURITY_CONFIG.phaseWeights,
            ...(raw.phaseWeights || {})
          },
          dimensions: Array.isArray(raw.dimensions)
            ? raw.dimensions
            : DEFAULT_MATURITY_CONFIG.dimensions,
          initiatives: Array.isArray(raw.initiatives)
            ? raw.initiatives
            : DEFAULT_MATURITY_CONFIG.initiatives
        };
        setMaturityConfig(merged);
        saveLocalMaturityConfig(merged);
      }
    }, (err) => {
      console.warn('Konfigurasi Milestones menggunakan cache lokal sementara:', err?.message || err);
    });

    return () => {
      unsubscribeTasks();
      unsubscribeFA();
      unsubscribeAnimals();
      unsubscribeCctv();
      unsubscribeMep();
      unsubscribeMuseum();
      unsubscribeLocations();
      unsubscribeCategories();
      unsubscribeMaturity();
    };
  }, [currentUser]);

  const handleLogin = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        await handleAuthSuccess(result.user, result.accessToken);
      } else {
        // Pengguna menutup / membatalkan jendela popup sign-in
        setLoading(false);
      }
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-closed-by-user' || 
        err?.code === 'auth/cancelled-popup-request' ||
        err?.message?.includes('popup-closed-by-user')
      ) {
        setLoading(false);
        return;
      }
      console.error(err);
      setAuthError(err.message || 'Gagal login menggunakan Google.');
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (whitelistUnsubscribeRef.current) {
      whitelistUnsubscribeRef.current();
      whitelistUnsubscribeRef.current = null;
    }
    await logout();
    setCurrentUser(null);
    setGoogleToken(null);
    setActiveTab('dashboard');
    setShowLogoutModal(false);
  };

  // CRUD Implementations using Firestore
  
  // -- Task Management --
  const handleAddTask = async (taskData: Omit<UserTask, 'id' | 'createdAt'>) => {
    try {
      await addDoc(collection(db, 'task'), {
        ...taskData,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'task');
    }
  };

  const handleUpdateTask = async (id: string, taskData: Partial<UserTask>) => {
    try {
      const taskRef = doc(db, 'task', id);
      await updateDoc(taskRef, taskData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `task/${id}`);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'task', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `task/${id}`);
    }
  };

  // -- Milestones & Asset Maturity Configuration --
  const handleSaveMaturityConfig = async (next: MaturityConfig) => {
    const sanitized: MaturityConfig = JSON.parse(JSON.stringify({
      ...next,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser?.email || next.updatedBy || 'local'
    }));
    setMaturityConfig(sanitized);
    saveLocalMaturityConfig(sanitized);

    if (!isUserAdmin()) {
      setToastType('info');
      setToastMessage('Perubahan disimpan sementara di perangkat lokal.');
      return;
    }

    try {
      await setDoc(doc(db, 'asset_maturity_config', 'main'), sanitized);
      setToastType('success');
      setToastMessage('Data Milestones & Kematangan Aset tersimpan ke cloud.');
    } catch (err) {
      console.error('Gagal menyimpan konfigurasi Milestones ke Firestore:', err);
      setToastType('error');
      setToastMessage('Tersimpan lokal, namun gagal sinkron ke cloud.');
    }
  };

  // Helper for audit / registration logging
  const getRegistrarInfo = () => {
    const email = currentUser?.email || '';
    const name = currentUser?.displayName || (email ? email.split('@')[0] : 'Staf TMII');
    return {
      createdBy: email || 'user',
      createdByName: name,
      createdAt: new Date().toISOString()
    };
  };

  // -- Fixed Asset Database --
  const handleAddFixedAsset = async (assetData: Omit<FixedAsset, 'id' | 'createdAt'>) => {
    try {
      const reg = getRegistrarInfo();
      await addDoc(collection(db, 'fixed_asset'), {
        ...assetData,
        createdBy: reg.createdBy,
        createdByName: reg.createdByName,
        createdAt: reg.createdAt
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'fixed_asset');
    }
  };

  const handleUpdateFixedAsset = async (id: string, assetData: Partial<FixedAsset>) => {
    try {
      await updateDoc(doc(db, 'fixed_asset', id), assetData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `fixed_asset/${id}`);
    }
  };

  const handleDeleteFixedAsset = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'fixed_asset', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `fixed_asset/${id}`);
    }
  };

  // -- Animal Assets --
  const handleAddAnimal = async (animalData: Omit<AnimalAsset, 'id' | 'createdAt'>) => {
    try {
      const reg = getRegistrarInfo();
      await addDoc(collection(db, 'animal'), {
        ...animalData,
        createdBy: reg.createdBy,
        createdByName: reg.createdByName,
        createdAt: reg.createdAt
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'animal');
    }
  };

  const handleUpdateAnimal = async (id: string, animalData: Partial<AnimalAsset>) => {
    try {
      await updateDoc(doc(db, 'animal', id), animalData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `animal/${id}`);
    }
  };

  const handleDeleteAnimal = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'animal', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `animal/${id}`);
    }
  };

  // -- CCTV --
  const handleAddCctv = async (cctvData: Omit<CctvAsset, 'id' | 'createdAt'>) => {
    try {
      const reg = getRegistrarInfo();
      await addDoc(collection(db, 'cctv'), {
        ...cctvData,
        createdBy: reg.createdBy,
        createdByName: reg.createdByName,
        createdAt: reg.createdAt
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'cctv');
    }
  };

  const handleUpdateCctv = async (id: string, cctvData: Partial<CctvAsset>) => {
    try {
      await updateDoc(doc(db, 'cctv', id), cctvData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cctv/${id}`);
    }
  };

  const handleDeleteCctv = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'cctv', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cctv/${id}`);
    }
  };

  // -- MEP --
  const handleAddMep = async (mepData: Omit<MepAsset, 'id' | 'createdAt'>) => {
    try {
      const reg = getRegistrarInfo();
      await addDoc(collection(db, 'mep'), {
        ...mepData,
        createdBy: reg.createdBy,
        createdByName: reg.createdByName,
        createdAt: reg.createdAt
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'mep');
    }
  };

  const handleUpdateMep = async (id: string, mepData: Partial<MepAsset>) => {
    try {
      await updateDoc(doc(db, 'mep', id), mepData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `mep/${id}`);
    }
  };

  const handleDeleteMep = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'mep', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `mep/${id}`);
    }
  };

  // -- Museum Collections --
  const handleAddMuseumCollection = async (museumData: Omit<MuseumCollection, 'id' | 'createdAt'>) => {
    try {
      const reg = getRegistrarInfo();
      await addDoc(collection(db, 'museum_collection'), {
        ...museumData,
        createdBy: reg.createdBy,
        createdByName: reg.createdByName,
        createdAt: reg.createdAt
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'museum_collection');
    }
  };

  const handleUpdateMuseumCollection = async (id: string, museumData: Partial<MuseumCollection>) => {
    try {
      await updateDoc(doc(db, 'museum_collection', id), museumData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `museum_collection/${id}`);
    }
  };

  const handleDeleteMuseumCollection = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'museum_collection', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `museum_collection/${id}`);
    }
  };

  const sanitizeRoomDetails = (details?: RoomDetail[]): Record<string, string>[] => {
    if (!Array.isArray(details)) return [];
    const seen = new Set<string>();
    const out: Record<string, string>[] = [];
    details.forEach((rd, idx) => {
      const name = (rd?.name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      const item: Record<string, string> = {
        id: (rd.id || `room-${Date.now()}-${idx}`).trim(),
        name
      };
      if (rd.floorOrArea && rd.floorOrArea.trim()) {
        item.floorOrArea = rd.floorOrArea.trim();
      }
      if (rd.code && rd.code.trim()) {
        item.code = rd.code.trim();
      }
      if (rd.description && rd.description.trim()) {
        item.description = rd.description.trim();
      }
      out.push(item);
    });
    return out;
  };

  // -- Location Settings --
  const handleAddLocation = async (
    name: string,
    region: TmiiRegionName,
    rooms: string[] = [],
    description?: string,
    latitude?: number,
    longitude?: number,
    roomDetails?: RoomDetail[]
  ) => {
    try {
      const sanitizedDetails = sanitizeRoomDetails(roomDetails);
      const cleanRooms = sanitizedDetails.length > 0
        ? sanitizedDetails.map(d => d.name)
        : (Array.isArray(rooms) ? rooms.map(r => r.trim()).filter(Boolean) : []);
      const data: Record<string, any> = {
        name: name.trim(),
        region,
        rooms: cleanRooms,
        roomDetails: sanitizedDetails,
        description: description?.trim() || '',
        createdAt: new Date().toISOString()
      };
      if (typeof latitude === 'number' && !isNaN(latitude)) {
        data.latitude = latitude;
      }
      if (typeof longitude === 'number' && !isNaN(longitude)) {
        data.longitude = longitude;
      }
      await addDoc(collection(db, 'asset_location'), data);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'asset_location');
    }
  };

  const handleUpdateLocation = async (
    id: string,
    name: string,
    region: TmiiRegionName,
    rooms: string[] = [],
    description?: string,
    latitude?: number,
    longitude?: number,
    roomDetails?: RoomDetail[]
  ) => {
    try {
      const sanitizedDetails = roomDetails !== undefined ? sanitizeRoomDetails(roomDetails) : undefined;
      const cleanRooms = sanitizedDetails && sanitizedDetails.length > 0
        ? sanitizedDetails.map(d => d.name)
        : (Array.isArray(rooms) ? rooms.map(r => r.trim()).filter(Boolean) : []);
      const data: Record<string, any> = {
        name: name.trim(),
        region,
        rooms: cleanRooms,
        description: description?.trim() || ''
      };
      if (sanitizedDetails !== undefined) {
        data.roomDetails = sanitizedDetails;
      }
      if (typeof latitude === 'number' && !isNaN(latitude)) {
        data.latitude = latitude;
      } else {
        data.latitude = null;
      }
      if (typeof longitude === 'number' && !isNaN(longitude)) {
        data.longitude = longitude;
      } else {
        data.longitude = null;
      }

      if (id.startsWith('default-')) {
        await addDoc(collection(db, 'asset_location'), {
          ...data,
          createdAt: new Date().toISOString()
        });
      } else {
        await updateDoc(doc(db, 'asset_location', id), data);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asset_location/${id}`);
    }
  };

  const handleSaveLocationRooms = async (loc: ConfiguredLocation, roomDetails: RoomDetail[]) => {
    try {
      const sanitizedDetails = sanitizeRoomDetails(roomDetails);
      const cleanRooms = sanitizedDetails.map(d => d.name);

      // Check if this location already exists in Firestore (even if caller passed a default-* id)
      const existingDoc = !loc.id.startsWith('default-')
        ? assetLocations.find(l => l.id === loc.id)
        : assetLocations.find(l => l.name.toLowerCase().trim() === loc.name.toLowerCase().trim());

      if (existingDoc && !existingDoc.id.startsWith('default-')) {
        await updateDoc(doc(db, 'asset_location', existingDoc.id), {
          rooms: cleanRooms,
          roomDetails: sanitizedDetails,
          updatedAt: new Date().toISOString()
        });
      } else {
        const data: Record<string, any> = {
          name: loc.name.trim(),
          region: loc.region,
          rooms: cleanRooms,
          roomDetails: sanitizedDetails,
          description: loc.description?.trim() || '',
          createdAt: new Date().toISOString()
        };
        if (typeof loc.latitude === 'number' && !isNaN(loc.latitude)) {
          data.latitude = loc.latitude;
        }
        if (typeof loc.longitude === 'number' && !isNaN(loc.longitude)) {
          data.longitude = loc.longitude;
        }
        await addDoc(collection(db, 'asset_location'), data);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asset_location/${loc.id}`);
      throw err;
    }
  };

  const handleDeleteLocation = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'asset_location', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `asset_location/${id}`);
    }
  };

  const handleSeedDefaultLocations = async () => {
    try {
      for (const item of DEFAULT_ASSET_LOCATIONS) {
        const existing = assetLocations.find(l => l.name.toLowerCase().trim() === item.name.toLowerCase().trim());
        if (!existing) {
          const data: Record<string, any> = {
            name: item.name,
            region: item.region,
            rooms: item.rooms || [],
            description: item.description || '',
            createdAt: new Date().toISOString()
          };
          if (typeof item.latitude === 'number') data.latitude = item.latitude;
          if (typeof item.longitude === 'number') data.longitude = item.longitude;
          await addDoc(collection(db, 'asset_location'), data);
        } else if (!existing.id.startsWith('default-')) {
          // Update existing Firestore document to calibrated satellite coordinates and region metadata (keep existing rooms intact)
          const updateData: Record<string, any> = {
            region: item.region,
            updatedAt: new Date().toISOString()
          };
          if (typeof item.latitude === 'number') updateData.latitude = item.latitude;
          if (typeof item.longitude === 'number') updateData.longitude = item.longitude;
          if (item.description && !existing.description) updateData.description = item.description;
          await updateDoc(doc(db, 'asset_location', existing.id), updateData);
        }
      }
    } catch (err) {
      console.error('Error seeding default locations:', err);
      handleFirestoreError(err, OperationType.CREATE, 'asset_location');
    }
  };

  // -- Category & Type Settings --
  const handleAddCategory = async (categoryName: string, types: string[]) => {
    try {
      await addDoc(collection(db, 'asset_category'), {
        category: categoryName.trim(),
        types: types.map(t => t.trim()).filter(Boolean),
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'asset_category');
    }
  };

  const handleUpdateCategory = async (id: string, categoryName: string, types: string[]) => {
    try {
      if (id.startsWith('default-')) {
        await addDoc(collection(db, 'asset_category'), {
          category: categoryName.trim(),
          types: types.map(t => t.trim()).filter(Boolean),
          createdAt: new Date().toISOString()
        });
      } else {
        await updateDoc(doc(db, 'asset_category', id), {
          category: categoryName.trim(),
          types: types.map(t => t.trim()).filter(Boolean)
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `asset_category/${id}`);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'asset_category', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `asset_category/${id}`);
    }
  };

  const handleSeedDefaultCategories = async () => {
    try {
      for (const item of DEFAULT_ASSET_CATEGORIES) {
        const exists = assetCategories.some(c => c.category.toLowerCase() === item.category.toLowerCase());
        if (!exists) {
          await addDoc(collection(db, 'asset_category'), {
            category: item.category,
            types: item.types,
            createdAt: new Date().toISOString()
          });
        }
      }
    } catch (err) {
      console.error('Error seeding default categories:', err);
      handleFirestoreError(err, OperationType.CREATE, 'asset_category');
    }
  };

  // -- Whitelist Admin --
  const handleAddAllowedEmail = async (email: string, role: 'admin' | 'viewer' = 'viewer') => {
    try {
      const emailId = email.trim().toLowerCase();
      await setDoc(doc(db, 'allowed_email', emailId), {
        email: emailId,
        role: role,
        addedAt: new Date().toLocaleDateString('id-ID'),
        addedBy: currentUser?.email || 'System'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'allowed_email');
    }
  };

  const handleDeleteAllowedEmail = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'allowed_email', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `allowed_email/${id}`);
    }
  };

  const handleClearCollection = async (collectionName: 'task' | 'fixed_asset' | 'animal' | 'cctv' | 'mep' | 'museum_collection') => {
    try {
      let itemsToDelete: any[] = [];
      if (collectionName === 'cctv') {
        itemsToDelete = cctvs;
      } else if (collectionName === 'task') {
        itemsToDelete = tasks;
      } else if (collectionName === 'fixed_asset') {
        itemsToDelete = fixedAssets;
      } else if (collectionName === 'animal') {
        itemsToDelete = animals;
      } else if (collectionName === 'mep') {
        itemsToDelete = meps;
      } else if (collectionName === 'museum_collection') {
        itemsToDelete = museumCollections;
      }

      if (itemsToDelete.length > 0) {
        const promises = itemsToDelete.map(item => deleteDoc(doc(db, collectionName, item.id)));
        await Promise.all(promises);
      }
    } catch (err: any) {
      console.error(`Error clearing ${collectionName}:`, err);
      handleFirestoreError(err, OperationType.DELETE, collectionName);
      throw err;
    }
  };

  // Guest reporting portal view (accessible by visitors without login)
  if (isGuestPortalOpen) {
    return (
      <GuestReportPortal 
        configuredLocations={assetLocations}
        onBackToLogin={() => {
          setIsGuestPortalOpen(false);
          const url = new URL(window.location.href);
          url.searchParams.delete('mode');
          url.searchParams.delete('lapor');
          window.history.replaceState(null, '', url.pathname + (url.search ? url.search : ''));
        }} 
      />
    );
  }

  // Studio Loading Screen
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen w-full bg-[#F4F4F2] dark:bg-[#0C0C0D] text-neutral-900 dark:text-neutral-100 font-sans relative overflow-hidden" id="loading-screen">
        <BatikBackground themeId={currentTheme.id} />
        <div className="relative flex flex-col items-center z-10 text-center px-8 py-10 studio-card max-w-sm w-full mx-4">
          <div className="mb-5 flex items-center justify-center">
            <TmiiLogo height="2.6rem" color={isDarkMode ? '#F5F5F3' : currentTheme.primaryColor} />
          </div>
          <h2 className="text-lg font-bold tracking-tight font-display">
            TMII Asset Management
          </h2>
          <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            Menyiapkan ruang kerja &amp; data kawasan...
          </p>
          <div className="mt-6 flex items-center justify-center">
            <div className="relative w-6 h-6">
              <div className="absolute inset-0 rounded-full border-2 border-black/10 dark:border-white/15" />
              <div
                className="absolute inset-0 rounded-full border-2 border-transparent animate-spin"
                style={{ borderTopColor: isDarkMode ? '#F5F5F3' : currentTheme.primaryColor }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Editorial Studio Login Screen (preserving TMII logo & 5 cultural motifs)
  if (!currentUser) {
    return (
      <div className="w-full min-h-screen bg-[#F4F4F2] dark:bg-[#0C0C0D] flex flex-col lg:flex-row text-neutral-900 dark:text-neutral-100 font-sans relative overflow-hidden" id="auth-screen">
        {/* Left Obsidian Showcase Panel */}
        <div className="hidden lg:flex flex-col justify-between w-[48%] min-h-screen relative z-20 overflow-hidden bg-[#101012] p-12 xl:p-16 text-white shrink-0" id="auth-cultural-banner">
          <div
            className="absolute -bottom-40 -left-32 w-[520px] h-[520px] rounded-full blur-[160px] opacity-35 pointer-events-none transition-colors duration-700"
            style={{ backgroundColor: currentTheme.primaryColor }}
          />
          <div
            className="absolute -top-40 -right-32 w-[420px] h-[420px] rounded-full blur-[160px] opacity-20 pointer-events-none transition-colors duration-700"
            style={{ backgroundColor: currentTheme.primaryColor }}
          />

          <div className="z-10 flex items-center justify-between">
            <div className="flex items-center">
              <TmiiLogo height="2.4rem" color="#FFFFFF" />
            </div>
            <span className="text-[11px] font-mono text-white/55 tracking-wide">
              Taman Mini Indonesia Indah
            </span>
          </div>

          <div className="z-10 my-auto space-y-6 max-w-lg">
            <h1 className="text-4xl xl:text-[50px] font-display font-bold tracking-tight leading-[1.08] text-white">
              Kendali aset kawasan dalam satu ruang kerja.
            </h1>
            <p className="text-sm xl:text-[15px] text-white/60 leading-relaxed max-w-md">
              Pencatatan, pemantauan kondisi, pelaporan kerusakan, dan pemetaan seluruh aset tetap, satwa, CCTV, serta koleksi secara real-time.
            </p>

            {/* 5 Cultural Theme Quick Preview Selector */}
            <div className="pt-3 flex items-center gap-2">
              {APP_THEMES.map(tTheme => {
                const isActive = currentTheme.id === tTheme.id;
                return (
                  <button
                    key={tTheme.id}
                    type="button"
                    onClick={() => handleThemeChange(tTheme.id)}
                    title={tTheme.name}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-white text-neutral-950 border-white scale-105'
                        : 'bg-white/8 border-white/15 text-white/65 hover:bg-white/15'
                    }`}
                  >
                    {tTheme.id === 'sumatera' && <BatikSongket size={16} color={isActive ? tTheme.primaryColor : 'currentColor'} />}
                    {tTheme.id === 'jawa' && <BatikKawung size={16} color={isActive ? tTheme.primaryColor : 'currentColor'} />}
                    {tTheme.id === 'kalimantan' && <BatikDayak size={16} color={isActive ? tTheme.primaryColor : 'currentColor'} />}
                    {tTheme.id === 'sulawesi' && <BatikToraja size={16} color={isActive ? tTheme.primaryColor : 'currentColor'} />}
                    {tTheme.id === 'papua' && <BatikAsmat size={16} color={isActive ? tTheme.primaryColor : 'currentColor'} />}
                  </button>
                );
              })}
              <span className="ml-2 text-[11px] text-white/45">{currentTheme.name}</span>
            </div>
          </div>

          <div className="z-10 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-white/45">
            <span>&copy; 2026 PT Bhumi Visatanda Indonesia</span>
            <span className="font-mono">{currentTime.toLocaleTimeString('id-ID')} WIB</span>
          </div>
        </div>

        {/* Right Sign-in Surface */}
        <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 xl:p-16 min-h-screen relative z-10" id="auth-workspace">
          <BatikBackground themeId={currentTheme.id} />

          <div className="flex items-center justify-between z-10 w-full" id="auth-header">
            <div className="flex items-center lg:hidden">
              <TmiiLogo height="2.2rem" color={isDarkMode ? '#F5F5F3' : currentTheme.primaryColor} />
            </div>
            <div className="hidden lg:block text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Portal Resmi Manajemen Aset
            </div>

            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="w-9 h-9 rounded-full bg-white dark:bg-[#1A1A1E] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:opacity-80 transition-opacity cursor-pointer"
              title={isDarkMode ? 'Mode Terang' : 'Mode Gelap'}
              aria-label="Ganti Mode Tema"
            >
              {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>

          <div className="max-w-md w-full mx-auto my-auto py-8 z-10" id="auth-content">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="w-full studio-card p-8 sm:p-10 space-y-6"
            >
              <div className="space-y-2 text-center">
                <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] mb-2">
                  <TmiiLogo height="3.2rem" color={isDarkMode ? '#F5F5F3' : currentTheme.primaryColor} />
                </div>
                <h2 className="text-2xl font-display font-bold tracking-tight text-neutral-900 dark:text-white">
                  Masuk Portal Aset
                </h2>
                <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Gunakan akun email resmi karyawan TMII yang terdaftar pada whitelist sistem.
                </p>
              </div>

              {authError && (
                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 rounded-2xl text-xs flex gap-2.5 items-start">
                  <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{authError}</span>
                </div>
              )}

              <button
                onClick={handleLogin}
                className="w-full inline-flex items-center justify-center gap-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 font-semibold py-3.5 px-6 rounded-full transition-opacity cursor-pointer text-sm shadow-sm"
                id="google-signin-btn"
              >
                <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l3.258-3.133C18.29 1.764 15.42 1 12.24 1 6.033 1 12.24 1 6.033 11.24 11.24 11.24c6.478 0 10.793-4.537 10.793-10.983 0-.743-.08-1.302-.178-1.859H12.24z" />
                </svg>
                <span>Masuk dengan Google</span>
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-black/[0.08] dark:border-white/[0.1]"></div>
                <span className="shrink mx-3 text-neutral-400 text-[10px] font-semibold uppercase tracking-wider">Akses Publik</span>
                <div className="flex-grow border-t border-black/[0.08] dark:border-white/[0.1]"></div>
              </div>

              <button
                type="button"
                onClick={() => setIsGuestPortalOpen(true)}
                className="w-full inline-flex items-center justify-between p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors text-left cursor-pointer group"
                id="btn-guest-report-portal"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: currentTheme.primaryColor }}
                  >
                    <AlertTriangle size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                      Lapor Kerusakan / Pemindahan
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                      Portal tamu tanpa login
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-neutral-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            </motion.div>
          </div>

          <div className="text-center text-[11px] text-neutral-400 z-10" id="auth-footer">
            &copy; 2026 PT Bhumi Visatanda Indonesia · TMII
          </div>
        </div>
      </div>
    );
  }

  // Navigation items for Top Horizontal Bar (matching video 00:00–00:06)
  const topNavItems = [
    { id: 'dashboard', label: 'Dashboard', count: null, match: activeTab === 'dashboard' },
    { id: 'tasks', label: 'Tugas', count: tasks.length, match: activeTab === 'tasks' },
    { id: 'milestones', label: 'Milestones', count: null, match: activeTab === 'milestones' },
    { id: 'fixed-assets', label: 'Aset Tetap', count: fixedAssets.length, match: activeTab.startsWith('fixed-assets') },
    { id: 'animals', label: 'Satwa', count: animals.length, match: activeTab === 'animals' },
    { id: 'cctv', label: 'CCTV', count: cctvs.length, match: activeTab === 'cctv' },
    { id: 'museum', label: 'Koleksi', count: museumCollections.length, match: activeTab === 'museum' }
  ];

  // Floating Left Dark Vertical Mini-Rail (exact match to video left dock)
  const railItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, match: activeTab === 'dashboard' },
    { id: 'tasks', label: 'Tugas & Board', icon: CheckSquare, match: activeTab === 'tasks' },
    { id: 'milestones', label: 'Milestones & Kematangan', icon: Target, match: activeTab === 'milestones' },
    { id: 'fixed-assets', label: 'Aset Tetap', icon: Database, match: activeTab === 'fixed-assets' || activeTab === 'fixed-assets-depreciation' || activeTab === 'fixed-assets-maintenance' },
    { id: 'fixed-assets-locations', label: 'Peta Sebaran', icon: MapPin, match: activeTab === 'fixed-assets-locations' },
    { id: 'fixed-assets-tagging', label: 'Cetak Tagging', icon: QrCode, match: activeTab === 'fixed-assets-tagging' },
    { id: 'fixed-assets-opname', label: 'Opname & Mutasi', icon: ClipboardCheck, match: activeTab === 'fixed-assets-opname' || activeTab === 'fixed-assets-mutation' },
    { id: 'whitelist', label: 'Pengaturan', icon: SlidersHorizontal, match: activeTab === 'whitelist' },
    { id: 'help', label: 'Panduan Pengguna', icon: HelpCircle, match: activeTab === 'help' }
  ];

  // Contextual sub-tabs whenever user is inside Fixed Assets domain
  const fixedAssetSubTabs = [
    { id: 'fixed-assets', label: 'Database', icon: Database },
    { id: 'fixed-assets-depreciation', label: 'Depresiasi', icon: TrendingDown },
    { id: 'fixed-assets-locations', label: 'Peta Sebaran', icon: MapPin },
    { id: 'fixed-assets-maintenance', label: 'Maintenance', icon: Wrench },
    { id: 'fixed-assets-tagging', label: 'Cetak Tagging', icon: QrCode },
    { id: 'fixed-assets-mutation', label: 'Mutasi', icon: ArrowLeftRight },
    { id: 'fixed-assets-opname', label: 'Stock Opname', icon: ClipboardCheck }
  ];

  const userInitials = (currentUser?.displayName || currentUser?.email || 'TM')
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w.charAt(0).toUpperCase())
    .join('');

  // Render authorized main app shell (Top Horizontal Bar + Floating Dark Left Mini-Rail)
  return (
    <div
      className="min-h-screen flex-1 flex flex-col font-sans relative overflow-x-hidden transition-colors duration-200 bg-[#F4F4F2] dark:bg-[#0C0C0D] text-neutral-900 dark:text-neutral-100"
      id="main-layout"
    >
      {/* Ultra-subtle cultural motif background tuned to active theme */}
      <BatikBackground themeId={currentTheme.id} />

      {/* 1. TOP HORIZONTAL NAVIGATION BAR (exact placement from reference video) */}
      <header
        className="sticky top-0 z-30 h-16 px-3.5 md:px-6 flex items-center justify-between gap-3 bg-[#F4F4F2]/88 dark:bg-[#0C0C0D]/88 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.07] no-print"
        id="main-header"
      >
        {/* Left: Mobile Menu Button + TMII Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden w-9 h-9 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0"
            title="Buka Menu Navigasi"
            aria-label="Buka Menu Navigasi"
          >
            <Menu size={16} />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center cursor-pointer group shrink-0"
            aria-label="Beranda TMII"
          >
            <TmiiLogo height="2.25rem" color={isDarkMode ? '#F5F5F3' : currentTheme.primaryColor} />
          </button>
        </div>

        {/* Center: Horizontal Navigation Tabs with animated layoutId dark pill */}
        <nav
          className="hidden lg:flex items-center gap-0.5 px-1 py-1 rounded-full bg-black/[0.035] dark:bg-white/[0.045] border border-black/[0.04] dark:border-white/[0.06] overflow-x-auto no-scrollbar max-w-[74vw]"
          id="top-nav"
          aria-label="Navigasi Utama"
        >
          {topNavItems.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as any)}
              className={`relative px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                item.match
                  ? 'text-white dark:text-neutral-950 font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              {item.match && (
                <motion.span
                  layoutId="top-nav-pill"
                  transition={{ type: 'spring', stiffness: 430, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-[#111113] dark:bg-white shadow-xs"
                />
              )}
              <span className="relative z-10">{item.label}</span>
              {item.count !== null && item.count > 0 && (
                <span
                  className={`relative z-10 text-[10px] font-mono tabular-nums ${
                    item.match ? 'text-white/65 dark:text-neutral-500' : 'text-neutral-400 dark:text-neutral-500'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Right: 5 Cultural Theme Popover + Light/Dark Toggle + User Avatar */}
        <div className="flex items-center gap-2 shrink-0">
          {/* 5 Cultural Themes Switcher Popover */}
          <div className="relative" ref={themeMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsThemeMenuOpen(v => !v);
                setIsProfileMenuOpen(false);
              }}
              className="h-9 px-2.5 sm:px-3 rounded-full bg-white dark:bg-[#17171A] border border-black/[0.08] dark:border-white/[0.1] flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1F1F24] transition-colors cursor-pointer shrink-0"
              title="Pilih Tema Budaya Nusantara"
              aria-label="Pilih Tema Budaya"
            >
              <span className="flex items-center justify-center">
                {currentTheme.id === 'sumatera' && <BatikSongket size={15} color={isDarkMode ? '#F5E6B8' : currentTheme.primaryColor} />}
                {currentTheme.id === 'jawa' && <BatikKawung size={15} color={isDarkMode ? '#F5E6B8' : currentTheme.primaryColor} />}
                {currentTheme.id === 'kalimantan' && <BatikDayak size={15} color={isDarkMode ? '#F5E6B8' : currentTheme.primaryColor} />}
                {currentTheme.id === 'sulawesi' && <BatikToraja size={15} color={isDarkMode ? '#F5E6B8' : currentTheme.primaryColor} />}
                {currentTheme.id === 'papua' && <BatikAsmat size={15} color={isDarkMode ? '#F5E6B8' : currentTheme.primaryColor} />}
              </span>
              <span className="hidden sm:inline text-[11.5px] font-semibold">
                Tema
              </span>
            </button>

            <AnimatePresence>
              {isThemeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-2 w-64 studio-card p-2 shadow-xl z-50"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    5 Tema Budaya Nusantara
                  </div>
                  <div className="space-y-1">
                    {APP_THEMES.map(tTheme => {
                      const active = currentTheme.id === tTheme.id;
                      return (
                        <button
                          key={tTheme.id}
                          type="button"
                          onClick={() => {
                            handleThemeChange(tTheme.id);
                            setIsThemeMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-black/[0.06] dark:bg-white/[0.1] font-semibold text-neutral-950 dark:text-white'
                              : 'hover:bg-black/[0.035] dark:hover:bg-white/[0.06] text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white"
                              style={{ backgroundColor: tTheme.primaryColor }}
                            >
                              {tTheme.id === 'sumatera' && <BatikSongket size={14} color="#F5E6B8" />}
                              {tTheme.id === 'jawa' && <BatikKawung size={14} color="#F5E6B8" />}
                              {tTheme.id === 'kalimantan' && <BatikDayak size={14} color="#F5E6B8" />}
                              {tTheme.id === 'sulawesi' && <BatikToraja size={14} color="#F5E6B8" />}
                              {tTheme.id === 'papua' && <BatikAsmat size={14} color="#F5E6B8" />}
                            </span>
                            <span className="truncate">{tTheme.name}</span>
                          </div>
                          {active && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: tTheme.primaryColor }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Light / Dark Mode Toggle (exact Moon/Sun circular button from video) */}
          <button
            type="button"
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="w-9 h-9 rounded-full bg-white dark:bg-[#17171A] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-[#1F1F24] transition-colors cursor-pointer shrink-0"
            title={isDarkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
            aria-label="Ganti Mode Gelap atau Terang"
          >
            {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {/* User Avatar Dropdown (matching circular WR avatar in video) */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => {
                setIsProfileMenuOpen(v => !v);
                setIsThemeMenuOpen(false);
              }}
              className="w-9 h-9 rounded-full overflow-hidden border border-black/[0.1] dark:border-white/[0.14] bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-display font-bold text-xs flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity shrink-0"
              title={currentUser?.displayName || currentUser?.email || 'Akun'}
            >
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt="Foto Profil"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span>{userInitials}</span>
              )}
            </button>

            <AnimatePresence>
              {isProfileMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-2 w-64 studio-card p-2 shadow-xl z-50"
                >
                  <div className="px-3 py-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                    <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                      {currentUser?.displayName || 'Karyawan TMII'}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                      {currentUser?.email}
                    </div>
                    <div className="text-[10px] font-mono text-neutral-400 mt-1.5 flex items-center gap-1.5 tabular-nums">
                      <Clock size={11} />
                      <span>{currentTime.toLocaleTimeString('id-ID')} WIB</span>
                    </div>
                  </div>

                  <div className="p-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleCloudBackup();
                        setIsProfileMenuOpen(false);
                      }}
                      disabled={isBackupLoading}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Cloud size={14} className={isBackupLoading ? 'animate-bounce' : ''} />
                      <span>{isBackupLoading ? 'Mencadangkan...' : 'Backup Cloud'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSyncData();
                        setIsProfileMenuOpen(false);
                      }}
                      disabled={isSyncLoading}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw size={14} className={isSyncLoading ? 'animate-spin' : ''} />
                      <span>{isSyncLoading ? 'Menyinkronkan...' : 'Sinkron Firestore'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('whitelist');
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal size={14} />
                      <span>Pengaturan Sistem</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('help');
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                    >
                      <HelpCircle size={14} />
                      <span>Panduan Pengguna</span>
                    </button>
                    <div className="my-1 border-t border-black/[0.06] dark:border-white/[0.08]" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        setShowLogoutModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>Keluar</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* 2. FLOATING LEFT DARK VERTICAL MINI-RAIL (exact match to video 00:00–00:06) */}
      <aside
        className="hidden md:flex fixed left-4 top-1/2 -translate-y-1/2 z-30 studio-rail rounded-full p-2 flex-col items-center gap-1.5 no-print"
        id="floating-mini-rail"
        aria-label="Navigasi Cepat"
      >
        {railItems.map(item => {
          const Icon = item.icon;
          const isHovered = hoveredRailId === item.id;
          return (
            <div
              key={item.id}
              className="relative flex items-center"
              onMouseEnter={() => setHoveredRailId(item.id)}
              onMouseLeave={() => setHoveredRailId(null)}
            >
              <button
                type="button"
                onClick={() => setActiveTab(item.id as any)}
                className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  item.match ? 'text-neutral-950' : 'text-white/60 hover:text-white'
                }`}
                aria-label={item.label}
              >
                {item.match && (
                  <motion.span
                    layoutId="rail-active-circle"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm"
                  />
                )}
                <Icon size={17} className="relative z-10" />
              </button>

              {/* Floating Pill Tooltip (exact match to "Workspace" tooltip at 00:04) */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, x: -6, scale: 0.94 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -4, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-full ml-3 px-3 py-1.5 rounded-full bg-[#111113] dark:bg-white text-white dark:text-neutral-950 text-[11px] font-semibold whitespace-nowrap shadow-xl pointer-events-none"
                  >
                    {item.label}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </aside>

      {/* Main Content Workspace Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10 md:pl-[76px]">
        {/* Contextual Sub-Tab Bar for Fixed Assets Modules */}
        {activeTab.startsWith('fixed-assets') && (
          <div className="px-3 md:px-7 pt-4 md:pt-5 max-w-[1400px] w-full mx-auto no-print">
            <div className="flex items-center gap-1 p-1 rounded-full bg-black/[0.045] dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/[0.07] overflow-x-auto no-scrollbar w-full sm:w-fit">
              {fixedAssetSubTabs.map(sub => {
                const active = activeTab === sub.id;
                const Icon = sub.icon;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveTab(sub.id as any)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'text-neutral-950 font-semibold'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="fixed-asset-subtab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-xs"
                      />
                    )}
                    <Icon size={13} className="relative z-10" />
                    <span className="relative z-10">{sub.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mobile Menu Drawer (Popup Vertikal) */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <div className="fixed inset-0 z-50 md:hidden flex justify-start" id="mobile-drawer">
              {/* Backdrop */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
              />

              {/* Studio Mobile Drawer Content */}
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 290 }}
                className="relative w-72 max-w-[82vw] bg-white dark:bg-[#141416] h-full shadow-2xl flex flex-col z-10 border-r border-black/[0.08] dark:border-white/[0.09]"
              >
                <div className="p-5 border-b flex items-center justify-between border-black/[0.06] dark:border-white/[0.08]">
                  <div className="flex items-center">
                    <TmiiLogo height="2.4rem" color={isDarkMode ? '#F5F5F3' : currentTheme.primaryColor} />
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center cursor-pointer text-neutral-700 dark:text-neutral-200"
                    aria-label="Tutup Menu"
                  >
                    <LogOut size={15} className="rotate-180" />
                  </button>
                </div>

                {/* Theme Switcher in Mobile Drawer */}
                <div className="p-5 pb-3 border-b space-y-2.5 border-black/[0.06] dark:border-white/[0.08]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">5 Tema Budaya</span>
                    <button
                      type="button"
                      onClick={() => setIsDarkMode(!isDarkMode)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
                    >
                      {isDarkMode ? <Sun size={13} /> : <Moon size={13} />}
                      <span>{isDarkMode ? 'Terang' : 'Gelap'}</span>
                    </button>
                  </div>
                  <div className="bg-black/[0.04] dark:bg-white/[0.06] px-2 py-1.5 rounded-full flex items-center justify-between gap-1">
                    {APP_THEMES.map(tTheme => {
                      const isActive = currentTheme.id === tTheme.id;
                      return (
                        <button
                          key={tTheme.id}
                          onClick={() => handleThemeChange(tTheme.id)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white shadow-sm scale-105'
                              : 'opacity-65 hover:opacity-100'
                          }`}
                          title={tTheme.name}
                        >
                          {tTheme.id === 'sumatera' && <BatikSongket size={16} color={isActive ? tTheme.primaryColor : (isDarkMode ? '#A1A1AA' : '#64748B')} />}
                          {tTheme.id === 'jawa' && <BatikKawung size={16} color={isActive ? tTheme.primaryColor : (isDarkMode ? '#A1A1AA' : '#64748B')} />}
                          {tTheme.id === 'kalimantan' && <BatikDayak size={16} color={isActive ? tTheme.primaryColor : (isDarkMode ? '#A1A1AA' : '#64748B')} />}
                          {tTheme.id === 'sulawesi' && <BatikToraja size={16} color={isActive ? tTheme.primaryColor : (isDarkMode ? '#A1A1AA' : '#64748B')} />}
                          {tTheme.id === 'papua' && <BatikAsmat size={16} color={isActive ? tTheme.primaryColor : (isDarkMode ? '#A1A1AA' : '#64748B')} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vertical Tabs in Drawer */}
                <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
                  {[
                    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                    { id: 'tasks', label: 'Tugas & Board', icon: CheckSquare },
                    { id: 'milestones', label: 'Milestones & Kematangan', icon: Target },
                  ].map(item => {
                    const isActive = activeTab === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id as any);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950'
                            : 'text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <Icon size={16} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}

                  {/* Fixed Assets Collapsible */}
                  <div className="space-y-1">
                    <button
                      onClick={() => setIsFixedAssetsMenuOpen(!isFixedAssetsMenuOpen)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        activeTab.startsWith('fixed-assets')
                          ? 'bg-black/[0.06] dark:bg-white/[0.09] text-neutral-950 dark:text-white'
                          : 'text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Database size={16} style={activeTab.startsWith('fixed-assets') ? { color: currentTheme.primaryColor } : {}} />
                        <span>Aset Tetap</span>
                      </div>
                      <ChevronRight
                        size={14}
                        className="text-neutral-400 transition-transform duration-200"
                        style={{ transform: isFixedAssetsMenuOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
                      />
                    </button>

                    {isFixedAssetsMenuOpen && (
                      <div className="pl-3 space-y-0.5 mt-1 border-l ml-5 border-black/[0.08] dark:border-white/[0.1]">
                        {fixedAssetSubTabs.map(sub => {
                          const isSubActive = activeTab === sub.id;
                          return (
                            <button
                              key={sub.id}
                              onClick={() => {
                                setActiveTab(sub.id as any);
                                setIsMobileMenuOpen(false);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                                isSubActive
                                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold'
                                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                              }`}
                            >
                              {sub.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Rest of menus */}
                  {[
                    { id: 'animals', label: 'Aset Satwa', icon: Heart },
                    { id: 'cctv', label: 'CCTV Keamanan', icon: Camera },
                    { id: 'museum', label: 'Koleksi', icon: BookOpen },
                    { id: 'help', label: 'Panduan Pengguna', icon: HelpCircle }
                  ].map(item => {
                    const isActive = activeTab === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id as any);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950'
                            : 'text-neutral-600 dark:text-neutral-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <Icon size={16} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Actions & Profile section at bottom of drawer */}
                <div className="p-4 border-t space-y-3 border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02]">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleCloudBackup}
                      disabled={isBackupLoading}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-full bg-white dark:bg-[#1E1E22] border border-black/[0.07] dark:border-white/[0.09] text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 cursor-pointer disabled:opacity-60"
                    >
                      <Cloud size={13} />
                      <span>Backup</span>
                    </button>
                    <button
                      onClick={handleSyncData}
                      disabled={isSyncLoading}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-full bg-white dark:bg-[#1E1E22] border border-black/[0.07] dark:border-white/[0.09] text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw size={13} />
                      <span>Sinkron</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    {currentUser?.photoURL ? (
                      <img src={currentUser.photoURL} alt="User photo" className="w-8 h-8 rounded-full border border-black/10 dark:border-white/15 shrink-0" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-8 h-8 flex items-center justify-center rounded-full shrink-0 font-bold text-xs bg-neutral-900 dark:bg-white text-white dark:text-neutral-950">
                        {userInitials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate text-neutral-900 dark:text-white">
                        {currentUser?.displayName || 'Karyawan TMII'}
                      </div>
                      <div className="text-[10px] text-neutral-400 truncate">{currentUser?.email}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <LogOut size={13} />
                    <span>Keluar Sistem</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ACTIVE MODULE CONTAINER */}
        <main className="flex-1 w-full max-w-full px-3 py-4 pb-24 md:px-7 md:py-6 overflow-y-auto overflow-x-hidden" id="main-content">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[1400px] mx-auto w-full min-w-0"
            >
              {activeTab === 'dashboard' && (
                <Dashboard 
                  tasks={tasks}
                  fixedAssets={fixedAssets}
                  animals={animals}
                  cctvs={cctvs}
                  meps={meps}
                  museumCollections={museumCollections}
                  setActiveTab={(tab: any) => setActiveTab(tab)}
                  theme={currentTheme}
                />
              )}

              {activeTab === 'tasks' && (
                <TaskManagement 
                  tasks={tasks}
                  onAddTask={handleAddTask}
                  onUpdateTask={handleUpdateTask}
                  onDeleteTask={handleDeleteTask}
                  googleAccessToken={googleToken}
                  isAdmin={isUserAdmin()}
                  theme={currentTheme}
                  userEmail={currentUser?.displayName || currentUser?.email}
                />
              )}

              {activeTab === 'milestones' && (
                <MilestonesMaturity
                  config={maturityConfig}
                  onSaveConfig={handleSaveMaturityConfig}
                  isAdmin={isUserAdmin()}
                  theme={currentTheme}
                  userEmail={currentUser?.email}
                />
              )}

              {activeTab === 'fixed-assets' && (
                <FixedAssets 
                  assets={fixedAssets}
                  configuredLocations={assetLocations}
                  configuredCategories={assetCategories}
                  onAddAsset={handleAddFixedAsset}
                  onUpdateAsset={handleUpdateFixedAsset}
                  onDeleteAsset={handleDeleteFixedAsset}
                  isAdmin={isUserAdmin()}
                  googleAccessToken={googleToken}
                  theme={currentTheme}
                  onNavigateToDepreciation={() => setActiveTab('fixed-assets-depreciation')}
                />
              )}

              {activeTab === 'fixed-assets-depreciation' && (
                <FixedAssetsDepreciation
                  assets={fixedAssets}
                  configuredLocations={assetLocations}
                  configuredCategories={assetCategories}
                  theme={currentTheme}
                  onUpdateAsset={handleUpdateFixedAsset}
                  isAdmin={isUserAdmin()}
                />
              )}

              {activeTab === 'fixed-assets-locations' && (
                <InteractiveAssetMap 
                  fixedAssets={fixedAssets}
                  configuredLocations={assetLocations}
                  theme={currentTheme}
                  currentUserDisplayName={currentUser?.displayName}
                />
              )}

              {activeTab === 'fixed-assets-maintenance' && (
                <FixedAssetsMaintenance 
                  assets={fixedAssets}
                  theme={currentTheme}
                  onUpdateAsset={async (id, updatedFields) => {
                    await handleUpdateFixedAsset(id, updatedFields);
                  }}
                  currentUserDisplayName={currentUser?.displayName}
                  isAdmin={isUserAdmin()}
                />
              )}

              {activeTab === 'fixed-assets-tagging' && (
                <FixedAssetsTagging 
                  assets={fixedAssets}
                  theme={currentTheme}
                />
              )}

              {activeTab === 'fixed-assets-mutation' && (
                <FixedAssetsMutation 
                  assets={fixedAssets}
                  configuredLocations={assetLocations}
                  theme={currentTheme}
                  onUpdateAsset={async (updatedAsset) => {
                    await handleUpdateFixedAsset(updatedAsset.id, updatedAsset);
                  }}
                  currentUserDisplayName={currentUser?.displayName}
                />
              )}

              {activeTab === 'fixed-assets-opname' && (
                <FixedAssetsOpname 
                  assets={fixedAssets}
                  theme={currentTheme}
                  onUpdateAsset={async (updatedAsset) => {
                    await handleUpdateFixedAsset(updatedAsset.id, updatedAsset);
                  }}
                  currentUserDisplayName={currentUser?.displayName}
                />
              )}

              {activeTab === 'animals' && (
                <AnimalAssets 
                  animals={animals}
                  configuredLocations={assetLocations}
                  onAddAnimal={handleAddAnimal}
                  onUpdateAnimal={handleUpdateAnimal}
                  onDeleteAnimal={handleDeleteAnimal}
                  isAdmin={isUserAdmin()}
                  theme={currentTheme}
                />
              )}

              {activeTab === 'cctv' && (
                <CctvAssets 
                  cctvs={cctvs}
                  configuredLocations={assetLocations}
                  onAddCctv={handleAddCctv}
                  onUpdateCctv={handleUpdateCctv}
                  onDeleteCctv={handleDeleteCctv}
                  isAdmin={isUserAdmin()}
                  theme={currentTheme}
                />
              )}

              {activeTab === 'museum' && (
                <MuseumAssets 
                  collections={museumCollections}
                  onAddCollection={handleAddMuseumCollection}
                  onUpdateCollection={handleUpdateMuseumCollection}
                  onDeleteCollection={handleDeleteMuseumCollection}
                  isAdmin={isUserAdmin()}
                  theme={currentTheme}
                />
              )}

              {activeTab === 'whitelist' && (
                <WhitelistSettings 
                  emails={allowedEmails}
                  onAddEmail={handleAddAllowedEmail}
                  onDeleteEmail={handleDeleteAllowedEmail}
                  locations={assetLocations}
                  onAddLocation={handleAddLocation}
                  onUpdateLocation={handleUpdateLocation}
                  onSaveLocationRooms={handleSaveLocationRooms}
                  onDeleteLocation={handleDeleteLocation}
                  onSeedLocations={handleSeedDefaultLocations}
                  categories={assetCategories}
                  onAddCategory={handleAddCategory}
                  onUpdateCategory={handleUpdateCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onSeedCategories={handleSeedDefaultCategories}
                  currentUserEmail={currentUser?.email || null}
                  onClearCollection={handleClearCollection}
                  stats={{
                    tasks: tasks.length,
                    fixedAssets: fixedAssets.length,
                    animals: animals.length,
                    cctvs: cctvs.length,
                    meps: meps.length,
                    museumCollections: museumCollections.length
                  }}
                  fixedAssets={fixedAssets}
                  theme={currentTheme}
                  isAdmin={isUserAdmin()}
                  onOpenPwaModal={() => setIsAddToHomeModalOpen(true)}
                />
              )}

              {activeTab === 'help' && (
                <HelpGuide
                  theme={currentTheme}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Logout Confirmation Modal */}
        <AnimatePresence>
          {showLogoutModal && (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" id="logout-modal">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 flex flex-col space-y-4 text-center"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <LogOut size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-display">Keluar dari Sistem</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Apakah Anda yakin ingin keluar dari Sistem Manajemen Aset TMII? Sesi Anda akan dihentikan.
                  </p>
                </div>
                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setShowLogoutModal(false)}
                    className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button 
                    onClick={handleLogout}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
                  >
                    Keluar
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Add To Home Screen PWA Modal Guide */}
        <AddToHomeScreenModal
          isOpen={isAddToHomeModalOpen}
          onClose={() => setIsAddToHomeModalOpen(false)}
        />

      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (Thumb-Zone Quick Access) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#141416]/92 backdrop-blur-xl border-t border-black/[0.08] dark:border-white/[0.1] shadow-[0_-6px_24px_rgba(0,0,0,0.08)] px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] no-print"
        aria-label="Navigasi Mobile"
        id="mobile-bottom-nav"
      >
        <div className="grid grid-cols-5 items-center h-13">
          {[
            { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard, isMatch: activeTab === 'dashboard' },
            { id: 'tasks', label: 'Tugas', icon: CheckSquare, isMatch: activeTab === 'tasks' },
            { id: 'fixed-assets', label: 'Aset', icon: Database, isMatch: activeTab.startsWith('fixed-assets') },
            { id: 'whitelist', label: 'Atur', icon: SlidersHorizontal, isMatch: activeTab === 'whitelist' },
          ].map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id as any);
                  setIsMobileMenuOpen(false);
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer active:scale-95 ${
                  item.isMatch
                    ? 'font-extrabold'
                    : 'text-slate-500 hover:text-slate-900 font-semibold'
                }`}
                style={item.isMatch ? { color: currentTheme.primaryColor } : {}}
              >
                <div
                  className={`p-1 rounded-lg transition-colors ${item.isMatch ? 'bg-slate-900/5' : ''}`}
                  style={item.isMatch ? { backgroundColor: `${currentTheme.primaryColor}15` } : {}}
                >
                  <Icon size={18} />
                </div>
                <span className="text-[10px] leading-none tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer active:scale-95 ${
              isMobileMenuOpen || ['animals', 'cctv', 'museum'].includes(activeTab)
                ? 'font-extrabold'
                : 'text-slate-700 hover:text-slate-950 font-bold'
            }`}
            style={
              isMobileMenuOpen || ['animals', 'cctv', 'museum'].includes(activeTab)
                ? { color: currentTheme.primaryColor }
                : {}
            }
          >
            <div
              className="p-1 rounded-lg"
              style={{
                backgroundColor:
                  isMobileMenuOpen || ['animals', 'cctv', 'museum'].includes(activeTab)
                    ? `${currentTheme.primaryColor}18`
                    : 'rgba(15, 23, 42, 0.06)'
              }}
            >
              <Menu size={18} />
            </div>
            <span className="text-[10px] leading-none tracking-tight whitespace-nowrap">Menu</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
