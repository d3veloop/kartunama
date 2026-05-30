import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocFromServer,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db, loginWithGoogle, logout, handleFirestoreError, OperationType } from "./firebase";
import { Contact, UserSettings } from "./types";
import {
  Sparkles,
  Search,
  Plus,
  LogOut,
  SlidersHorizontal,
  FolderKanban,
  Download,
  CheckCircle2,
  AlertCircle,
  Database,
  Building,
  User as UserIcon,
  Filter,
  RefreshCw,
} from "lucide-react";

import CameraCapture from "./components/CameraCapture";
import ContactForm from "./components/ContactForm";
import ContactCard from "./components/ContactCard";
import ClassificationSettings from "./components/ClassificationSettings";

// Default taxonomies as fallbacks
const DEFAULT_INDUSTRIES = [
  "Teknologi",
  "Ekspor & Impor",
  "Manufaktur",
  "Pertanian & Pangan",
  "Keuangan",
  "Logistik",
  "Kesehatan"
];
const DEFAULT_LOCATIONS = [
  "Jakarta",
  "Surabaya",
  "Medan",
  "Bandung",
  "Singapura",
  "Tokyo"
];
const DEFAULT_PRIORITIES = ["High", "Medium", "Low"];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [connectionTested, setConnectionTested] = useState(false);

  // User-defined taxonomies state
  const [industries, setIndustries] = useState<string[]>(DEFAULT_INDUSTRIES);
  const [locations, setLocations] = useState<string[]>(DEFAULT_LOCATIONS);
  const [projectPriorities, setProjectPriorities] = useState<string[]>(DEFAULT_PRIORITIES);
  const [customTaxonomies, setCustomTaxonomies] = useState<Record<string, string[]>>({});

  // View States
  const [showForm, setShowForm] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [showClassificationSettings, setShowClassificationSettings] = useState(false);
  const [showOcrSection, setShowOcrSection] = useState(false);

  // Form Initial values when triggered from standard OCR card scan
  const [prefilledFromOcr, setPrefilledFromOcr] = useState<{
    name: string;
    email: string;
    phone: string;
    company: string;
    jobTitle: string;
    address: string;
    website: string;
    notes: string;
    cardPhoto: string;
    industry: string;
    location: string;
    projectPriority: string;
    customClassifications?: Record<string, string>;
  } | null>(null);

  // Filters state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedPriority, setSelectedPriority] = useState("");

  const [notif, setNotif] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Trigger brief alert notification
  const notify = (text: string, type: "success" | "error" = "success") => {
    setNotif({ text, type });
    setTimeout(() => setNotif(null), 4000);
  };

  // 1. Connection diagnostic check
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, "test", "connection"));
        setConnectionTested(true);
      } catch (error) {
        if (error instanceof Error && error.message.includes("offline")) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();
  }, []);

  // 2. Track Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 3. Load user settings & categories dynamically from Firestore if logged in
  useEffect(() => {
    if (!user) return;

    const settingsDocPath = `userSettings/${user.uid}`;
    const docRef = doc(db, "userSettings", user.uid);

    const unsubscribe = onSnapshot(
      docRef,
      async (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as UserSettings;
          if (data.industries) setIndustries(data.industries);
          if (data.locations) setLocations(data.locations);
          if (data.projectPriorities) setProjectPriorities(data.projectPriorities);
          if (data.customTaxonomies) setCustomTaxonomies(data.customTaxonomies);
        } else {
          // Document doesn't exist, create it with default taxonomies
          try {
            const initialSettings: UserSettings = {
              userId: user.uid,
              industries: DEFAULT_INDUSTRIES,
              locations: DEFAULT_LOCATIONS,
              projectPriorities: DEFAULT_PRIORITIES,
              customTaxonomies: {},
              updatedAt: serverTimestamp(),
            };
            await setDoc(docRef, initialSettings);
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, settingsDocPath);
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, settingsDocPath);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // 4. Load contacts list in real-time
  useEffect(() => {
    if (!user) {
      setContacts([]);
      return;
    }

    setContactsLoading(true);
    const contactsPath = "contacts";
    const contactsQuery = query(
      collection(db, "contacts"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      contactsQuery,
      (snapshot) => {
        const loaded: Contact[] = [];
        snapshot.forEach((doc) => {
          const d = doc.data();
          loaded.push({
            id: doc.id,
            ...d,
          } as Contact);
        });
        setContacts(loaded);
        setContactsLoading(false);
      },
      (error) => {
        setContactsLoading(false);
        handleFirestoreError(error, OperationType.LIST, contactsPath);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Add/Update Taxonomies Handler
  const handleUpdateTaxonomies = async (
    type: "industries" | "locations" | "projectPriorities",
    newList: string[]
  ) => {
    if (!user) return;
    const settingsDocPath = `userSettings/${user.uid}`;
    try {
      const docRef = doc(db, "userSettings", user.uid);
      await updateDoc(docRef, {
        [type]: newList,
        updatedAt: serverTimestamp(),
      });
      notify("Opsi klasifikasi kustom berhasil diperbarui!");
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, settingsDocPath);
    }
  };

  // Quick helper to insert taxonomies on form-submit on-the-fly
  const handleAddNewTaxonomy = async (
    type: "industry" | "location" | "projectPriority",
    name: string
  ) => {
    if (type === "industry" && !industries.includes(name)) {
      await handleUpdateTaxonomies("industries", [...industries, name]);
    } else if (type === "location" && !locations.includes(name)) {
      await handleUpdateTaxonomies("locations", [...locations, name]);
    } else if (type === "projectPriority" && !projectPriorities.includes(name)) {
      await handleUpdateTaxonomies("projectPriorities", [...projectPriorities, name]);
    }
  };

  const handleUpdateCustomTaxonomies = async (categoryName: string, newList: string[]) => {
    if (!user) return;
    const settingsDocPath = `userSettings/${user.uid}`;
    try {
      const docRef = doc(db, "userSettings", user.uid);
      const updatedTaxonomies = {
        ...customTaxonomies,
        [categoryName]: newList,
      };
      await updateDoc(docRef, {
        customTaxonomies: updatedTaxonomies,
        updatedAt: serverTimestamp(),
      });
      notify(`Kategori "${categoryName}" berhasil diperbarui!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, settingsDocPath);
    }
  };

  const handleCreateNewClassificationCategory = async (categoryName: string) => {
    if (!user) return;
    const settingsDocPath = `userSettings/${user.uid}`;
    try {
      const docRef = doc(db, "userSettings", user.uid);
      const updatedTaxonomies = {
        ...customTaxonomies,
        [categoryName]: [],
      };
      await updateDoc(docRef, {
        customTaxonomies: updatedTaxonomies,
        updatedAt: serverTimestamp(),
      });
      notify(`Klasifikasi utama "${categoryName}" berhasil ditambahkan!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, settingsDocPath);
    }
  };

  const handleDeleteClassificationCategory = async (categoryName: string) => {
    if (!user) return;
    const settingsDocPath = `userSettings/${user.uid}`;
    try {
      const docRef = doc(db, "userSettings", user.uid);
      const updatedTaxonomies = { ...customTaxonomies };
      delete updatedTaxonomies[categoryName];
      await updateDoc(docRef, {
        customTaxonomies: updatedTaxonomies,
        updatedAt: serverTimestamp(),
      });
      notify(`Klasifikasi utama "${categoryName}" berhasil dihapus.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, settingsDocPath);
    }
  };

  const handleAddNewCustomTaxonomyOption = async (categoryName: string, optionName: string) => {
    if (!user) return;
    const list = customTaxonomies[categoryName] || [];
    if (!list.includes(optionName)) {
      await handleUpdateCustomTaxonomies(categoryName, [...list, optionName]);
    }
  };

  // Add or edit contact
  const handleSaveContact = async (values: any) => {
    if (!user) return;
    const contactsPath = "contacts";

    try {
      if (editingContact) {
        // Edit flow
        const docRef = doc(db, "contacts", editingContact.id);
        const contactDocPath = `contacts/${editingContact.id}`;
        
        await updateDoc(docRef, {
          ...values,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, contactDocPath));

        notify(`Kontak "${values.name}" berhasil diubah!`);
      } else {
        // Create flow
        const colRef = collection(db, "contacts");
        await addDoc(colRef, {
          ...values,
          userId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, contactsPath));

        notify(`Kontak "${values.name}" berhasil ditambahkan ke database!`);
      }

      // Close panel and reset states
      setShowForm(false);
      setEditingContact(null);
      setPrefilledFromOcr(null);
      setShowOcrSection(false);
    } catch (err: any) {
      console.error(err);
      notify(err.message || "Gagal menyimpan kontak.", "error");
    }
  };

  // Delete Contact
  const handleDeleteContact = async (contactId: string) => {
    if (!user) return;
    const contactDocPath = `contacts/${contactId}`;
    try {
      const docRef = doc(db, "contacts", contactId);
      await deleteDoc(docRef);
      notify("Kontak berhasil dihapus dari database.");
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, contactDocPath);
    }
  };

  // Trigger form prefill from extracted card AI payload
  const handleOcrExtraction = async (extracted: any) => {
    // 1. Determine location/branch based on the extracted address
    let determinedLocation = extracted.suggestedLocation || "";
    const addressText = extracted.address || "";
    
    if (addressText && Array.isArray(locations)) {
      // Look for a case-insensitive match of any known corporate location/branch inside address
      const matchedBranch = locations.find(loc => {
        const escapedLoc = loc.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`\\b${escapedLoc}\\b`, 'i');
        return regex.test(addressText) || addressText.toLowerCase().includes(loc.toLowerCase());
      });
      if (matchedBranch) {
        determinedLocation = matchedBranch;
        console.log(`Successfully mapped location "${determinedLocation}" based on extracted address: "${addressText}"`);
      }
    }

    let determinedIndustry = extracted.suggestedIndustry || "";

    // Automatically detect and update taxonomy categories if newly suggested by the AI
    let updatedIndustries = [...industries];
    let updatedLocations = [...locations];
    let taxonomiesUpdated = false;

    if (determinedIndustry && !industries.includes(determinedIndustry)) {
      updatedIndustries.push(determinedIndustry);
      setIndustries(updatedIndustries);
      taxonomiesUpdated = true;
    }

    if (determinedLocation && !locations.includes(determinedLocation)) {
      updatedLocations.push(determinedLocation);
      setLocations(updatedLocations);
      taxonomiesUpdated = true;
    }

    if (taxonomiesUpdated && user) {
      try {
        const docRef = doc(db, "userSettings", user.uid);
        await updateDoc(docRef, {
          industries: updatedIndustries,
          locations: updatedLocations,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error("Failed to sync auto-detected taxonomies:", err);
      }
    }

    // 2. Harmonize fields to match ContactForm expectations (industry, location, projectPriority)
    const prefilledData = {
      name: extracted.name || "",
      email: extracted.email || "",
      phone: extracted.phone || "",
      company: extracted.company || "",
      jobTitle: extracted.jobTitle || "",
      address: addressText,
      website: extracted.website || "",
      notes: extracted.notes || "",
      cardPhoto: extracted.cardPhoto || "",
      industry: determinedIndustry,
      location: determinedLocation,
      projectPriority: extracted.suggestedPriority || "Medium",
      customClassifications: {},
    };

    setPrefilledFromOcr(prefilledData);
    setEditingContact(null);
    setShowForm(true);
    notify("Berhasil mengekstrak kartu nama! Sektor industri dan wilayah lokasi telah terdeteksi otomatis.");
  };

  // Export Filtered Contacts to CSV
  const exportFilteredToCSV = () => {
    if (filteredContacts.length === 0) {
      alert("Tidak ada kontak untuk diekspor.");
      return;
    }

    const headers = [
      "Nama Lengkap",
      "E-mail",
      "No. Telepon",
      "Perusahaan",
      "Jabatan",
      "Alamat",
      "Situs Web",
      "Sektor Industri",
      "Lokasi",
      "Prioritas Proyek",
      "Catatan",
    ];

    const csvRows = [
      headers.join(","), // Headers index
      ...filteredContacts.map((contact) =>
        [
          `"${contact.name.replace(/"/g, '""')}"`,
          `"${(contact.email || "").replace(/"/g, '""')}"`,
          `"${(contact.phone || "").replace(/"/g, '""')}"`,
          `"${(contact.company || "").replace(/"/g, '""')}"`,
          `"${(contact.jobTitle || "").replace(/"/g, '""')}"`,
          `"${(contact.address || "").replace(/"/g, '""')}"`,
          `"${(contact.website || "").replace(/"/g, '""')}"`,
          `"${(contact.industry || "").replace(/"/g, '""')}"`,
          `"${(contact.location || "").replace(/"/g, '""')}"`,
          `"${(contact.projectPriority || "").replace(/"/g, '""')}"`,
          `"${(contact.notes || "").replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ];

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Ekspor_Database_Kontak_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify("Database berhasil diekspor ke berkas CSV!");
  };

  // Filtering Logic
  const filteredContacts = contacts.filter((c) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(searchLower) ||
      (c.company || "").toLowerCase().includes(searchLower) ||
      (c.jobTitle || "").toLowerCase().includes(searchLower) ||
      (c.email || "").toLowerCase().includes(searchLower) ||
      (c.phone || "").toLowerCase().includes(searchLower) ||
      (c.notes || "").toLowerCase().includes(searchLower);

    const matchesIndustry = selectedIndustry === "" || c.industry === selectedIndustry;
    const matchesLocation = selectedLocation === "" || c.location === selectedLocation;
    const matchesPriority = selectedPriority === "" || c.projectPriority === selectedPriority;

    return matchesSearch && matchesIndustry && matchesLocation && matchesPriority;
  });

  // Basic counters for analytics/statistics display
  const totalCount = contacts.length;
  const highPriorityCount = contacts.filter(
    (c) => c.projectPriority?.toLowerCase() === "high" || c.projectPriority?.toLowerCase() === "tinggi"
  ).length;
  const uniqueIndustriesCount = new Set(contacts.map((c) => c.industry).filter(Boolean)).size;
  const uniqueLocationsCount = new Set(contacts.map((c) => c.location).filter(Boolean)).size;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center font-sans text-slate-100">
        <div className="p-4 rounded-full bg-white/5 border border-white/10 text-indigo-400 animate-spin">
          <RefreshCw className="w-8 h-8" />
        </div>
        <span className="text-xs text-slate-400 font-semibold mt-4">Memuat autentikasi aman...</span>
      </div>
    );
  }

  // Not logged in UI (Beautiful Portal Hero Landing for cross-device synchronization)
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between font-sans relative overflow-hidden">
        
        {/* Deep atmospheric backdrop with slow glowing gradient orb highlights */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950 opacity-90 pointer-events-none z-0"></div>
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none z-0 animate-pulse duration-[8000ms]"></div>
        <div className="absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none z-0 animate-pulse duration-[10000ms]"></div>

        {/* Simple elegant top navbar - Frosted Glass */}
        <header className="px-6 py-4 bg-white/5 backdrop-blur-xl border-b border-white/10 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-400 text-slate-900 rounded-xl shadow-lg shadow-emerald-400/20">
              <Database className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-white tracking-wider text-sm font-display">KONTX <span className="text-xs text-emerald-400 font-normal ml-1">Sync</span></span>
          </div>
          <span className="text-[10px] bg-white/5 border border-white/10 px-2 py-1 rounded text-slate-300 font-mono">v1.2.0 Cloud-Sync</span>
        </header>

        {/* Hero Banner Component */}
        <main className="max-w-5xl mx-auto px-6 py-12 flex-1 flex flex-col md:flex-row items-center justify-center gap-12 relative z-10">
          
          <div className="flex-1 space-y-6 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-emerald-400 text-xs font-semibold backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" />
              Didukung oleh AI Gemini 1.5 Flash
            </div>

            <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display">
              Kelola Database Kontak & Kartu Nama dengan <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-indigo-400 font-extrabold">Keleluasaan AI</span>
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed font-normal max-w-xl">
              Ambil gambar kartu nama dari kamera atau upload file berkas, dan sistem kecerdasan buatan kami akan langsung membaca teks, menyusun parameter kontak secara otomatis, serta mengklasifikasikan data untuk diselaraskan ke database Anda.
            </p>

            <div className="p-5 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl space-y-3.5 shadow-xl max-w-md mx-auto md:mx-0">
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5 pb-2.5 border-b border-white/5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Fitur Utama Aplikasi
              </h3>
              <ul className="text-xs text-slate-200 space-y-2.5 font-medium">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  Pemindaian & OCR Kartu Nama berbasis AI Instan
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  Mendukung input manual kustomisasi penuh
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                  Klasifikasi fleksibel (Industri, Lokasi, Prioritas)
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                  Sinkronisasi cloud otomatis waktu-nyata lintas gawai
                </li>
              </ul>
            </div>
          </div>

          <div className="w-full max-w-sm bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl flex flex-col items-center justify-center text-center space-y-6 shrink-0">
            <div className="p-4 bg-emerald-400/10 text-emerald-400 rounded-2xl border border-emerald-400/20">
              <Database className="w-12 h-12" />
            </div>
            
            <div>
              <h2 className="text-lg font-bold text-white font-display">Sinkronisasi Cloud Aktif</h2>
              <p className="text-xs text-slate-300 mt-1 max-w-[250px] mx-auto text-center leading-relaxed">
                Silakan masuk dengan akun Google Anda untuk memulai penyimpanan, kustomisasi klasifikasi, dan akses lintas perangkat.
              </p>
            </div>

            <button
              onClick={loginWithGoogle}
              className="w-full py-3 bg-white hover:bg-slate-100 text-slate-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2.5 shadow-lg hover:shadow-white/10 transition-all cursor-pointer"
            >
              <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-8s3.529-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c6.478 0 10.793-4.537 10.793-10.986 0-.745-.079-1.312-.176-1.875H12.24z" />
              </svg>
              Masuk dengan Akun Google
            </button>

            <span className="text-[10px] text-slate-400">
              Aman &middot; Menggunakan Firebase Authentication & Google Cloud
            </span>
          </div>

        </main>

        <footer className="py-6 border-t border-white/5 bg-white/[0.02] text-center text-xs text-slate-400 relative z-10">
          <span>Database Kontak Bisnis &copy; 2026. Semua Hak Cipta Dilindungi.</span>
        </footer>

      </div>
    );
  }

  // Logged-in Core App UI
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16 relative overflow-x-hidden">
      
      {/* Decorative floating blur backdrops */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950 opacity-90 pointer-events-none z-0"></div>
      <div className="absolute top-1/3 left-1/12 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-1/3 right-1/12 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none z-0"></div>

      <div className="relative z-10">
        {/* Dynamic alert notification toast */}
        {notif && (
          <div className="fixed top-24 right-6 z-50 animate-bounce duration-500">
            <div className={`px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold flex items-center gap-2 backdrop-blur-xl ${
              notif.type === "success" 
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-350"
                : "bg-rose-500/10 border-rose-500/30 text-rose-350"
            }`}>
              {notif.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
              <span>{notif.text}</span>
            </div>
          </div>
        )}

        {/* Main Top Header */}
        <header className="sticky top-0 z-40 bg-slate-950/40 backdrop-blur-xl border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-400 text-slate-900 rounded-xl shadow-lg shadow-emerald-400/20">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-extrabold text-white tracking-wider text-sm sm:text-base font-display">KONTX <span className="text-xs text-emerald-400 font-normal">Sync</span></h1>
                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Penyimpanan & Validasi Ekspor Kontak Kerja</p>
              </div>
            </div>

            {/* User profile details and log out */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-bold text-white">{user.displayName || user.email}</span>
                <span className="text-[10px] text-slate-400 font-mono">{user.email}</span>
              </div>

              {user.photoURL ? (
                <img src={user.photoURL} alt="Foto profil" className="w-8 h-8 rounded-full border border-white/20 shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-slate-200 shrink-0">
                  <UserIcon className="w-4.5 h-4.5" />
                </div>
              )}

              <button
                onClick={logout}
                className="p-1.5 bg-white/5 border border-white/10 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                title="Keluar akun"
              >
                <LogOut className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Primary Container Grid */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 space-y-6">

          {/* Dynamic Analytics & Info Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-2">
            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-4 shadow-xl transition-all hover:border-white/20 hover:bg-white/10">
              <span className="block text-[10px] font-bold text-indigo-400 uppercase tracking-widest font-display">Total Kontak</span>
              <span className="text-2xl font-black text-white tracking-tight block mt-1">{totalCount}</span>
              <span className="text-[9px] text-slate-400 font-medium mt-1 block">Tersimpan di Cloud</span>
            </div>

            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-4 shadow-xl transition-all hover:border-white/20 hover:bg-white/10">
              <span className="block text-[10px] font-bold text-rose-400 uppercase tracking-widest font-display">Prioritas Tinggi</span>
              <span className="text-2xl font-black text-rose-400 tracking-tight block mt-1">{highPriorityCount}</span>
              <span className="text-[9px] text-slate-400 font-medium mt-1 block">Perlu Tindak Lanjut</span>
            </div>

            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-4 shadow-xl transition-all hover:border-white/20 hover:bg-white/10">
              <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-display">Sektor Industri</span>
              <span className="text-2xl font-black text-white tracking-tight block mt-1">{uniqueIndustriesCount}</span>
              <span className="text-[9px] text-slate-400 font-medium mt-1 block">Kategori Terisi</span>
            </div>

            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-4 shadow-xl transition-all hover:border-white/20 hover:bg-white/10">
              <span className="block text-[10px] font-bold text-sky-450 uppercase tracking-widest font-display">Negara / Kota</span>
              <span className="text-2xl font-black text-emerald-400 tracking-tight block mt-1">{uniqueLocationsCount}</span>
              <span className="text-[9px] text-slate-400 font-medium mt-1 block">Asal Wilayah</span>
            </div>
          </div>

          {/* Interactive panels: Form, Settings, and/or OCR scanner */}
          <div className="space-y-6">
            {showClassificationSettings && (
              <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-1 shadow-2xl">
                <ClassificationSettings
                  industries={industries}
                  locations={locations}
                  projectPriorities={projectPriorities}
                  customTaxonomies={customTaxonomies}
                  onUpdateTaxonomies={handleUpdateTaxonomies}
                  onUpdateCustomTaxonomies={handleUpdateCustomTaxonomies}
                  onCreateNewClassificationCategory={handleCreateNewClassificationCategory}
                  onDeleteClassificationCategory={handleDeleteClassificationCategory}
                  onClose={() => setShowClassificationSettings(false)}
                />
              </div>
            )}

            {showOcrSection && !showForm && (
              <div className="space-y-4">
                <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-1 shadow-2xl">
                  <CameraCapture onExtractionComplete={handleOcrExtraction} locations={locations} industries={industries} />
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowOcrSection(false)}
                    className="text-xs text-slate-400 hover:text-slate-200 font-semibold cursor-pointer py-1 px-3 bg-white/5 border border-white/5 hover:border-white/10 rounded-lg transition-colors"
                  >
                    Tutup Pemindai
                  </button>
                </div>
              </div>
            )}

            {showForm && (
              <div className="bg-white/5 backdrop-blur-2xl border border-white/15 p-6 rounded-3xl shadow-2xl">
                <ContactForm
                  initialValues={editingContact ? {
                    name: editingContact.name,
                    email: editingContact.email,
                    phone: editingContact.phone,
                    company: editingContact.company,
                    jobTitle: editingContact.jobTitle,
                    address: editingContact.address,
                    website: editingContact.website,
                    notes: editingContact.notes,
                    cardPhoto: editingContact.cardPhoto,
                    industry: editingContact.industry,
                    location: editingContact.location,
                    projectPriority: editingContact.projectPriority,
                    customClassifications: editingContact.customClassifications || {},
                  } : prefilledFromOcr}
                  industries={industries}
                  locations={locations}
                  projectPriorities={projectPriorities}
                  customTaxonomies={customTaxonomies}
                  onAddNewTaxonomy={handleAddNewTaxonomy}
                  onAddNewCustomTaxonomyOption={handleAddNewCustomTaxonomyOption}
                  onSubmit={handleSaveContact}
                  onCancel={() => {
                    setShowForm(false);
                    setEditingContact(null);
                    setPrefilledFromOcr(null);
                  }}
                />
              </div>
            )}
          </div>

          {/* Table / List Controls Area */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-xl p-6 rounded-3xl shadow-xl space-y-6">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white font-display">Daftar Kontak Database Anda</h2>
                <p className="text-xs text-slate-400">Total {filteredContacts.length} kontak ditemukan dari kriteria filter Anda.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setEditingContact(null);
                    setPrefilledFromOcr(null);
                    setShowForm(true);
                  }}
                  className="px-3.5 py-2 bg-white/10 hover:bg-white/15 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors border border-white/10 hover:border-white/20 cursor-pointer shadow-inner"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  Input Manual
                </button>

                <button
                  onClick={() => {
                    setShowOcrSection(true);
                    setShowForm(false);
                  }}
                  className="px-4 py-2 bg-emerald-400 hover:bg-emerald-505 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-lg shadow-emerald-400/20 hover:scale-[1.01] active:translate-y-0.5 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-slate-950 fill-slate-950/20" />
                  Foto Kartu Nama
                </button>

                <button
                  onClick={() => setShowClassificationSettings(!showClassificationSettings)}
                  className="px-3.5 py-2 bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
                  Atur Opsi Klasifikasi
                </button>

                <button
                  onClick={exportFilteredToCSV}
                  className="px-3.5 py-2 bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Ekspor kontak terfilter ke berkas CSV"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  Ekspor CSV
                </button>
              </div>
            </div>

            {/* Search and Filters panel */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-white/5 border border-white/10 rounded-2xl p-4">
              
              {/* Search */}
              <div className="relative md:col-span-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama, perusahaan..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white/5 text-slate-100 placeholder-white/30 border border-white/10 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 outline-none rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold transition-all"
                />
              </div>

              {/* Filter Sektor */}
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 pl-3 pr-1.5 py-1 rounded-xl text-xs md:col-span-1">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={selectedIndustry}
                  onChange={(e) => setSelectedIndustry(e.target.value)}
                  className="w-full bg-transparent py-0.5 outline-none font-semibold text-slate-300 text-[11px]"
                >
                  <option value="" className="bg-slate-900 text-slate-100">Semua Sektor Industri</option>
                  {industries.map((ind) => (
                    <option key={ind} value={ind} className="bg-slate-900 text-slate-100">{ind}</option>
                  ))}
                </select>
              </div>

              {/* Filter Lokasi */}
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 pl-3 pr-1.5 py-1 rounded-xl text-xs md:col-span-1">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full bg-transparent py-0.5 outline-none font-semibold text-slate-300 text-[11px]"
                >
                  <option value="" className="bg-slate-900 text-slate-100">Semua Lokasi</option>
                  {locations.map((loc) => (
                    <option key={loc} value={loc} className="bg-slate-900 text-slate-100">{loc}</option>
                  ))}
                </select>
              </div>

              {/* Filter Prioritas */}
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 pl-3 pr-1.5 py-1 rounded-xl text-xs md:col-span-1">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                  className="w-full bg-transparent py-0.5 outline-none font-semibold text-slate-300 text-[11px]"
                >
                  <option value="" className="bg-slate-900 text-slate-100">Semua Prioritas</option>
                  {projectPriorities.map((prio) => (
                    <option key={prio} value={prio} className="bg-slate-900 text-slate-100">{prio}</option>
                  ))}
                </select>
              </div>

            </div>

            {/* Table display (large viewport) or list viewport */}
            {contactsLoading ? (
              <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center">
                <RefreshCw className="w-7 h-7 animate-spin text-emerald-400" />
                <span className="text-xs font-semibold mt-3 text-slate-300">Sinkronisasi kontak real-time...</span>
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="py-20 text-center flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-2xl bg-white/[0.01]">
                <Building className="w-10 h-10 text-white/20 mb-3" />
                <h3 className="font-bold text-white text-sm">Belum Ada Kontak yang Sesuai</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
                  Silakan ubah filter pencarian Anda, tambah kontak mandiri, atau ambil foto kartu nama langsung untuk memasukkan entri masukan data.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredContacts.map((contact) => (
                  <ContactCard
                    key={contact.id}
                    contact={contact}
                    onEdit={(c) => {
                      setEditingContact(c);
                      setPrefilledFromOcr(null);
                      setShowForm(true);
                    }}
                    onDelete={handleDeleteContact}
                  />
                ))}
              </div>
            )}

          </div>

        </main>
      </div>

    </div>
  );
}
