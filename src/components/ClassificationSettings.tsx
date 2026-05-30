import React, { useState } from "react";
import { Plus, X, Trash2, Sliders, HelpCircle } from "lucide-react";

interface ClassificationSettingsProps {
  industries: string[];
  locations: string[];
  projectPriorities: string[];
  customTaxonomies?: Record<string, string[]>;
  onUpdateTaxonomies: (type: 'industries' | 'locations' | 'projectPriorities', newList: string[]) => void;
  onUpdateCustomTaxonomies?: (categoryName: string, newList: string[]) => void;
  onCreateNewClassificationCategory?: (categoryName: string) => void;
  onDeleteClassificationCategory?: (categoryName: string) => void;
  onClose: () => void;
}

export default function ClassificationSettings({
  industries,
  locations,
  projectPriorities,
  customTaxonomies = {},
  onUpdateTaxonomies,
  onUpdateCustomTaxonomies,
  onCreateNewClassificationCategory,
  onDeleteClassificationCategory,
  onClose,
}: ClassificationSettingsProps) {
  const [activeTab, setActiveTab] = useState<string>('industries');
  const [newVal, setNewVal] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");

  const getCurrentList = () => {
    if (activeTab === 'industries') return industries;
    if (activeTab === 'locations') return locations;
    if (activeTab === 'projectPriorities') return projectPriorities;
    return customTaxonomies[activeTab] || [];
  };

  const getTabTitle = () => {
    if (activeTab === 'industries') return "Sektor Industri";
    if (activeTab === 'locations') return "Wilayah Lokasi";
    if (activeTab === 'projectPriorities') return "Skala Prioritas Proyek";
    return activeTab;
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVal = newVal.trim();
    if (!cleanVal) return;
    
    const currentList = getCurrentList();
    if (currentList.includes(cleanVal)) {
      alert("Kategori ini sudah ada di dalam daftar!");
      return;
    }

    const updated = [...currentList, cleanVal];
    if (activeTab === 'industries' || activeTab === 'locations' || activeTab === 'projectPriorities') {
      onUpdateTaxonomies(activeTab, updated);
    } else {
      onUpdateCustomTaxonomies?.(activeTab, updated);
    }
    setNewVal("");
  };

  const handleDeleteItem = (itemToDelete: string) => {
    const currentList = getCurrentList();
    const updated = currentList.filter(item => item !== itemToDelete);
    if (activeTab === 'industries' || activeTab === 'locations' || activeTab === 'projectPriorities') {
      onUpdateTaxonomies(activeTab, updated);
    } else {
      onUpdateCustomTaxonomies?.(activeTab, updated);
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCat = newCategoryName.trim();
    if (!cleanCat) return;

    const lowerCat = cleanCat.toLowerCase();
    if (
      lowerCat === "sektor industri" ||
      lowerCat === "wilayah lokasi" ||
      lowerCat === "skala prioritas" ||
      lowerCat === "industries" ||
      lowerCat === "locations" ||
      lowerCat === "projectpriorities" ||
      Object.keys(customTaxonomies).some(k => k.toLowerCase() === lowerCat)
    ) {
      alert("Klasifikasi utama dengan nama ini sudah ada!");
      return;
    }

    onCreateNewClassificationCategory?.(cleanCat);
    setActiveTab(cleanCat);
    setNewCategoryName("");
  };

  return (
    <div className="bg-white/5 rounded-2xl border border-white/10 backdrop-blur-md shadow-2xl p-6">
      <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg border border-emerald-500/20">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white font-display">Pengaturan Klasifikasi Kontak</h2>
            <p className="text-xs text-slate-400">Kelola opsi dinamis untuk Sektor Industri, Lokasi, dan klasifikasi utama tambahan.</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-white/10 text-slate-400 hover:text-white rounded-full transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Tab Selection */}
        <div className="md:col-span-1 flex flex-col gap-1.5 border-r border-white/5 pr-2">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1 block">KLASIFIKASI BAWAAN</span>
          
          <button
            onClick={() => setActiveTab('industries')}
            className={`px-3 py-2 text-left text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'industries'
                ? "bg-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-400/10"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            🏢 Sektor Industri ({industries.length})
          </button>
          
          <button
            onClick={() => setActiveTab('locations')}
            className={`px-3 py-2 text-left text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'locations'
                ? "bg-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-400/10"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            📍 Wilayah Lokasi ({locations.length})
          </button>

          <button
            onClick={() => setActiveTab('projectPriorities')}
            className={`px-3 py-2 text-left text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'projectPriorities'
                ? "bg-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-400/10"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            ⚡ Skala Prioritas ({projectPriorities.length})
          </button>

          {/* Dynamic Custom Taxonomies section */}
          {Object.keys(customTaxonomies).length > 0 && (
            <div className="mt-4 pt-3 border-t border-white/5 space-y-1.5">
              <span className="text-[10px] text-slate-405 font-bold uppercase tracking-wider block">KLASIFIKASI KUSTOM</span>
              {Object.entries(customTaxonomies).map(([catName, list]) => (
                <div key={catName} className="group relative">
                  <button
                    onClick={() => setActiveTab(catName)}
                    className={`w-full pr-8 pl-3 py-1.5 text-left text-xs font-semibold rounded-lg transition-all truncate ${
                      activeTab === catName
                        ? "bg-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-400/10"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    🏷️ {catName} ({list.length})
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Apakah Anda yakin ingin menghapus klasifikasi utama "${catName}" beserta semua opsinya?`)) {
                        onDeleteClassificationCategory?.(catName);
                        setActiveTab('industries');
                      }
                    }}
                    className="absolute top-1/2 -translate-y-1/2 right-2 opacity-0 group-hover:opacity-100 p-0.5 text-slate-450 hover:text-rose-400 hover:bg-rose-500/20 rounded cursor-pointer transition-all"
                    title={`Hapus klasifikasi "${catName}"`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Dynamically Add New Classification Category */}
          <div className="mt-4 pt-4 border-t border-white/5 space-y-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">TAMBAH KLASIFIKASI</span>
            <form onSubmit={handleCreateCategory} className="space-y-1.5">
              <input
                type="text"
                placeholder="Misal: Status Hubungan..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="w-full px-2.5 py-1.5 text-[10px] bg-white/5 border border-white/10 text-white placeholder-white/20 rounded-lg focus:border-emerald-400 outline-none font-medium transition-all"
              />
              <button
                type="submit"
                className="w-full py-1 bg-emerald-400/10 hover:bg-emerald-400/20 border border-emerald-400/20 text-emerald-300 font-bold text-[10px] rounded-lg cursor-pointer transition-all flex items-center justify-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> Buat Kategori Baru
              </button>
            </form>
          </div>
        </div>

        {/* Tab Panel */}
        <div className="md:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 font-display">Daftar Pilihan: {getTabTitle()}</h3>
            <span className="text-[10px] text-slate-400 font-medium">Klik &apos;Hapus&apos; untuk mencabut opsi dari daftar</span>
          </div>

          {/* Form to add item */}
          <form onSubmit={handleAddItem} className="flex gap-2">
            <input
              type="text"
              required
              placeholder={`Tambah pilihan untuk ${getTabTitle()} baru...`}
              value={newVal}
              onChange={(e) => setNewVal(e.target.value)}
              className="px-3.5 py-1.5 text-xs bg-white/5 border border-white/10 text-white placeholder-white/30 focus:border-emerald-400 rounded-lg outline-none flex-1 font-medium transition-all"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1 shrink-0 cursor-pointer shadow-lg shadow-emerald-400/5 transition-colors"
            >
              <Plus className="w-4.5 h-4.5" /> Tambah
            </button>
          </form>

          {/* Table list of items */}
          <div className="border border-white/10 rounded-xl divide-y divide-white/5 overflow-hidden max-h-[220px] overflow-y-auto bg-white/[0.02]">
            {getCurrentList().length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs">
                Belum ada opsi klasifikasi kustom di tabs ini.
              </div>
            ) : (
              getCurrentList().map((item) => (
                <div key={item} className="p-2.5 hover:bg-white/5 flex items-center justify-between text-xs text-slate-200 font-semibold group transition-all">
                  <span className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {item}
                  </span>
                  
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 rounded-md transition-all cursor-pointer"
                    title={`Hapus dari ${getTabTitle()}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="p-3 bg-white/5 border border-white/5 text-[10px] text-slate-300 rounded-lg flex gap-1.5 items-start">
            <HelpCircle className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              Daftar klasifikasi di atas diselaraskan ke database cloud secara instan. Mengubah atau menghapus kategori di sini tidak akan menghapus data yang sudah terlanjur disimpan pada kontak lama, melainkan hanya merapikan opsi pilihan drop-down masukan baru.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-4 border-t border-white/10 flex justify-end">
        <button
          onClick={onClose}
          className="px-4 py-1.5 bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
        >
          Selesai & Tutup
        </button>
      </div>
    </div>
  );
}
