import React, { useState, useEffect } from "react";
import { Plus, X, Sparkles } from "lucide-react";

interface ContactFormProps {
  initialValues: {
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
  } | null;
  industries: string[];
  locations: string[];
  projectPriorities: string[];
  customTaxonomies?: Record<string, string[]>;
  onSubmit: (values: {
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
  }) => void;
  onCancel: () => void;
  onAddNewTaxonomy?: (type: 'industry' | 'location' | 'projectPriority', name: string) => void;
  onAddNewCustomTaxonomyOption?: (categoryName: string, name: string) => void;
}

export default function ContactForm({
  initialValues,
  industries,
  locations,
  projectPriorities,
  customTaxonomies = {},
  onSubmit,
  onCancel,
  onAddNewTaxonomy,
  onAddNewCustomTaxonomyOption,
}: ContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [address, setAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [notes, setNotes] = useState("");
  const [cardPhoto, setCardPhoto] = useState("");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [projectPriority, setProjectPriority] = useState("");

  // Extensible classification states
  const [customVals, setCustomVals] = useState<Record<string, string>>({});
  const [showAddCustom, setShowAddCustom] = useState<Record<string, boolean>>({});
  const [newCustomText, setNewCustomText] = useState<Record<string, string>>({});

  // Track if fields are AI-extracted to highlight them elegantly
  const [isAiExtracted, setIsAiExtracted] = useState<Record<string, boolean>>({});

  // Quick inputs for custom on-the-fly taxonomy insertion
  const [showAddIndustry, setShowAddIndustry] = useState(false);
  const [newIndustryText, setNewIndustryText] = useState("");
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [newLocationText, setNewLocationText] = useState("");
  const [showAddPriority, setShowAddPriority] = useState(false);
  const [newPriorityText, setNewPriorityText] = useState("");

  useEffect(() => {
    if (initialValues) {
      setName(initialValues.name || "");
      setEmail(initialValues.email || "");
      setPhone(initialValues.phone || "");
      setCompany(initialValues.company || "");
      setJobTitle(initialValues.jobTitle || "");
      setAddress(initialValues.address || "");
      setWebsite(initialValues.website || "");
      setNotes(initialValues.notes || "");
      setCardPhoto(initialValues.cardPhoto || "");
      setIndustry(initialValues.industry || "");
      setLocation(initialValues.location || "");
      setProjectPriority(initialValues.projectPriority || "");

      // Match custom fields
      const loadedCustoms: Record<string, string> = {};
      Object.keys(customTaxonomies).forEach((cat) => {
        loadedCustoms[cat] = initialValues.customClassifications?.[cat] || "";
      });
      setCustomVals(loadedCustoms);

      // If initialValues were populated via the AI scan (has cardPhoto or suggestions)
      if (initialValues.cardPhoto) {
        const extractionFlags: Record<string, boolean> = {
          name: !!initialValues.name,
          email: !!initialValues.email,
          phone: !!initialValues.phone,
          company: !!initialValues.company,
          jobTitle: !!initialValues.jobTitle,
          address: !!initialValues.address,
          website: !!initialValues.website,
          notes: !!initialValues.notes,
          industry: !!initialValues.industry,
          location: !!initialValues.location,
          projectPriority: !!initialValues.projectPriority,
        };
        // Add dynamic inputs flags
        Object.keys(customTaxonomies).forEach((cat) => {
          extractionFlags[`custom_${cat}`] = !!initialValues.customClassifications?.[cat];
        });
        setIsAiExtracted(extractionFlags);
      } else {
        setIsAiExtracted({});
      }
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setCompany("");
      setJobTitle("");
      setAddress("");
      setWebsite("");
      setNotes("");
      setCardPhoto("");
      setIndustry(industries[0] || "");
      setLocation(locations[0] || "");
      setProjectPriority(projectPriorities[0] || "Medium");

      const loadedCustoms: Record<string, string> = {};
      Object.entries(customTaxonomies).forEach(([cat, list]) => {
        loadedCustoms[cat] = list[0] || "";
      });
      setCustomVals(loadedCustoms);
      setIsAiExtracted({});
    }
  }, [initialValues, industries, locations, projectPriorities, customTaxonomies]);

  const handleCreateTaxonomy = (type: 'industry' | 'location' | 'projectPriority') => {
    let nameToAdd = "";
    if (type === 'industry') {
      nameToAdd = newIndustryText.trim();
      if (nameToAdd && onAddNewTaxonomy) {
        onAddNewTaxonomy('industry', nameToAdd);
        setIndustry(nameToAdd);
        setNewIndustryText("");
        setShowAddIndustry(false);
      }
    } else if (type === 'location') {
      nameToAdd = newLocationText.trim();
      if (nameToAdd && onAddNewTaxonomy) {
        onAddNewTaxonomy('location', nameToAdd);
        setLocation(nameToAdd);
        setNewLocationText("");
        setShowAddLocation(false);
      }
    } else if (type === 'projectPriority') {
      nameToAdd = newPriorityText.trim();
      if (nameToAdd && onAddNewTaxonomy) {
        onAddNewTaxonomy('projectPriority', nameToAdd);
        setProjectPriority(nameToAdd);
        setNewPriorityText("");
        setShowAddPriority(false);
      }
    }
  };

  const handleCreateCustomOpt = (categoryName: string) => {
    const text = (newCustomText[categoryName] || "").trim();
    if (text && onAddNewCustomTaxonomyOption) {
      onAddNewCustomTaxonomyOption(categoryName, text);
      setCustomVals((prev) => ({ ...prev, [categoryName]: text }));
      setNewCustomText((prev) => ({ ...prev, [categoryName]: "" }));
      setShowAddCustom((prev) => ({ ...prev, [categoryName]: false }));
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert("Nama lengkap wajib diisi.");
    onSubmit({
      name,
      email,
      phone,
      company,
      jobTitle,
      address,
      website,
      notes,
      cardPhoto,
      industry: industry || (industries[0] || ""),
      location: location || (locations[0] || ""),
      projectPriority: projectPriority || (projectPriorities[0] || "Medium"),
      customClassifications: customVals,
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <div>
          <h2 className="text-lg font-bold text-white font-display">
            {initialValues ? "Ubah Detail Kontak" : "Tambah Kontak Baru Manual / Hasil Scan"}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Silakan lengkapi atau sesuaikan informasi data kontak beserta parameter klasifikasi dinamis Anda.
          </p>
        </div>
        {initialValues?.cardPhoto && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-xs font-semibold border border-emerald-500/20 animate-pulse">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/25" />
            Terisi dari Kartu Nama
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Side: Photo display (if extracted) & Core Fields */}
        <div className="space-y-4">
          
          {cardPhoto && (
            <div className="bg-white/5 border border-white/5 rounded-2xl p-3">
              <span className="block text-xs font-semibold text-slate-300 mb-2">Sumber Foto Kartu Nama</span>
              <div className="relative aspect-[3/2] w-full rounded-xl overflow-hidden bg-slate-950 border border-white/10">
                <img src={cardPhoto} alt="Business card crop" className="w-full h-full object-contain" />
                <button
                  type="button"
                  onClick={() => setCardPhoto("")}
                  className="absolute top-2 right-2 p-1 bg-black/70 text-white rounded-full hover:bg-black/95 transition-colors text-xs flex items-center justify-center cursor-pointer"
                  title="Hapus foto dari kontak"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Name Field */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
              Nama Lengkap <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Budi Santoso"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setIsAiExtracted({ ...isAiExtracted, name: false });
              }}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                isAiExtracted.name 
                  ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                  : "bg-white/5 border-white/10 text-white placeholder-white/30"
              }`}
            />
            {isAiExtracted.name && (
              <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Hasil konversi AI
              </span>
            )}
          </div>

          {/* Company Field & JobTitle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Perusahaan / Institusi
              </label>
              <input
                type="text"
                placeholder="Contoh: PT Swasta Mandiri"
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  setIsAiExtracted({ ...isAiExtracted, company: false });
                }}
                className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                  isAiExtracted.company 
                    ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                    : "bg-white/5 border-white/10 text-white placeholder-white/30"
                }`}
              />
              {isAiExtracted.company && (
                <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                  <Sparkles className="w-3 h-3 text-indigo-400" /> Hasil konversi AI
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Jabatan / Posisi
              </label>
              <input
                type="text"
                placeholder="Contoh: Project Manager"
                value={jobTitle}
                onChange={(e) => {
                  setJobTitle(e.target.value);
                  setIsAiExtracted({ ...isAiExtracted, jobTitle: false });
                }}
                className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                  isAiExtracted.jobTitle 
                    ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                    : "bg-white/5 border-white/10 text-white placeholder-white/30"
                }`}
              />
              {isAiExtracted.jobTitle && (
                <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                  <Sparkles className="w-3 h-3 text-indigo-400" /> Hasil konversi AI
                </span>
              )}
            </div>
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                E-mail
              </label>
              <input
                type="email"
                placeholder="budi@domain.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setIsAiExtracted({ ...isAiExtracted, email: false });
                }}
                className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                  isAiExtracted.email 
                    ? "bg-indigo-500/15 border-indigo-505/30 text-white"
                    : "bg-white/5 border-white/10 text-white placeholder-white/30"
                }`}
              />
              {isAiExtracted.email && (
                <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                  <Sparkles className="w-3 h-3 text-indigo-400" /> Hasil konversi AI
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                Nomor Telepon
              </label>
              <input
                type="text"
                placeholder="+62 812-3456-7890"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setIsAiExtracted({ ...isAiExtracted, phone: false });
                }}
                className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                  isAiExtracted.phone 
                    ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                    : "bg-white/5 border-white/10 text-white placeholder-white/30"
                }`}
              />
              {isAiExtracted.phone && (
                <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                  <Sparkles className="w-3 h-3 text-indigo-400" /> Hasil konversi AI
                </span>
              )}
            </div>
          </div>

          {/* Website */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
              Situs Web (URL)
            </label>
            <input
              type="text"
              placeholder="www.perusahaan.com"
              value={website}
              onChange={(e) => {
                setWebsite(e.target.value);
                setIsAiExtracted({ ...isAiExtracted, website: false });
              }}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                isAiExtracted.website 
                  ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                  : "bg-white/5 border-white/10 text-white placeholder-white/30"
              }`}
            />
            {isAiExtracted.website && (
              <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Hasil konversi AI
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Taxonomy (Flexible User-Managed Classification) & Address/Notes */}
        <div className="space-y-4">
          
          {/* Industry Classification */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Sektor Industri
              </label>
              {!showAddIndustry && (
                <button
                  type="button"
                  onClick={() => setShowAddIndustry(true)}
                  className="text-xs text-emerald-450 hover:text-emerald-400 font-semibold flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> Tambah Baru
                </button>
              )}
            </div>
            
            {showAddIndustry ? (
              <div className="flex gap-2 mb-2 p-2 border border-white/10 bg-white/5 rounded-xl">
                <input
                  type="text"
                  placeholder="Kategori Sektor Baru..."
                  value={newIndustryText}
                  onChange={(e) => setNewIndustryText(e.target.value)}
                  className="bg-slate-900 border border-white/10 px-2 py-1 text-xs text-white rounded outline-none focus:border-indigo-500 flex-1"
                />
                <button
                  type="button"
                  onClick={() => handleCreateTaxonomy('industry')}
                  className="bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-2.5 py-1 rounded transition-colors"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddIndustry(false)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : null}

            <select
              value={industry}
              onChange={(e) => {
                setIndustry(e.target.value);
                setIsAiExtracted({ ...isAiExtracted, industry: false });
              }}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                isAiExtracted.industry 
                  ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                  : "bg-white/5 border border-white/10 text-slate-100"
              }`}
            >
              <option value="" className="bg-slate-900 text-slate-100">-- Tanpa Sektor --</option>
              {industries.map((ind) => (
                <option key={ind} value={ind} className="bg-slate-900 text-slate-100">{ind}</option>
              ))}
            </select>
            {isAiExtracted.industry && (
              <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Saran dari AI: <span className="underline font-bold">{industry}</span>
              </span>
            )}
          </div>

          {/* Location Classification */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Lokasi / Cabang
              </label>
              {!showAddLocation && (
                <button
                  type="button"
                  onClick={() => setShowAddLocation(true)}
                  className="text-xs text-emerald-450 hover:text-emerald-400 font-semibold flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> Tambah Baru
                </button>
              )}
            </div>
            
            {showAddLocation ? (
              <div className="flex gap-2 mb-2 p-2 border border-white/10 bg-white/5 rounded-xl">
                <input
                  type="text"
                  placeholder="Nama Lokasi Baru..."
                  value={newLocationText}
                  onChange={(e) => setNewLocationText(e.target.value)}
                  className="bg-slate-900 border border-white/10 px-2 py-1 text-xs text-white rounded outline-none focus:border-indigo-500 flex-1"
                />
                <button
                  type="button"
                  onClick={() => handleCreateTaxonomy('location')}
                  className="bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-2.5 py-1 rounded transition-colors"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddLocation(false)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : null}

            <select
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setIsAiExtracted({ ...isAiExtracted, location: false });
              }}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                isAiExtracted.location 
                  ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                  : "bg-white/5 border border-white/10 text-slate-100"
              }`}
            >
              <option value="" className="bg-slate-900 text-slate-100">-- Tanpa Lokasi --</option>
              {locations.map((loc) => (
                <option key={loc} value={loc} className="bg-slate-900 text-slate-100">{loc}</option>
              ))}
            </select>
            {isAiExtracted.location && (
              <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Saran dari AI: <span className="underline font-bold">{location}</span>
              </span>
            )}
          </div>

          {/* Project Priority Classification */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Prioritas Proyek Tindak Lanjut
              </label>
              {!showAddPriority && (
                <button
                  type="button"
                  onClick={() => setShowAddPriority(true)}
                  className="text-xs text-emerald-450 hover:text-emerald-400 font-semibold flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> Tambah Baru
                </button>
              )}
            </div>
            
            {showAddPriority ? (
              <div className="flex gap-2 mb-2 p-2 border border-white/10 bg-white/5 rounded-xl">
                <input
                  type="text"
                  placeholder="Prioritas baru..."
                  value={newPriorityText}
                  onChange={(e) => setNewPriorityText(e.target.value)}
                  className="bg-slate-900 border border-white/10 px-2 py-1 text-xs text-white rounded outline-none focus:border-indigo-500 flex-1"
                />
                <button
                  type="button"
                  onClick={() => handleCreateTaxonomy('projectPriority')}
                  className="bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-2.5 py-1 rounded transition-colors"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddPriority(false)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : null}

            <select
              value={projectPriority}
              onChange={(e) => {
                setProjectPriority(e.target.value);
                setIsAiExtracted({ ...isAiExtracted, projectPriority: false });
              }}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                isAiExtracted.projectPriority 
                  ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                  : "bg-white/5 border border-white/10 text-slate-100"
              }`}
            >
              {projectPriorities.map((p) => (
                <option key={p} value={p} className="bg-slate-900 text-slate-100">{p}</option>
              ))}
            </select>
            {isAiExtracted.projectPriority && (
              <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Saran dari AI: <span className="underline font-bold">{projectPriority}</span>
              </span>
            )}
          </div>

          {/* Dynamic Extra Custom Classifications */}
          {customTaxonomies && Object.entries(customTaxonomies).map(([categoryName, options]) => {
            const isExtracted = isAiExtracted[`custom_${categoryName}`];
            const showAdd = showAddCustom[categoryName];
            const val = customVals[categoryName] || "";

            return (
              <div key={categoryName}>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                    {categoryName}
                  </label>
                  {!showAdd && (
                    <button
                      type="button"
                      onClick={() => setShowAddCustom((prev) => ({ ...prev, [categoryName]: true }))}
                      className="text-xs text-emerald-450 hover:text-emerald-400 font-semibold flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" /> Tambah Baru
                    </button>
                  )}
                </div>

                {showAdd && (
                  <div className="flex gap-2 mb-2 p-2 border border-white/10 bg-white/5 rounded-xl">
                    <input
                      type="text"
                      placeholder={`Opsi ${categoryName} baru...`}
                      value={newCustomText[categoryName] || ""}
                      onChange={(e) => setNewCustomText((prev) => ({ ...prev, [categoryName]: e.target.value }))}
                      className="bg-slate-900 border border-white/10 px-2 py-1 text-xs text-white rounded outline-none focus:border-indigo-500 flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => handleCreateCustomOpt(categoryName)}
                      className="bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-2.5 py-1 rounded transition-colors"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddCustom((prev) => ({ ...prev, [categoryName]: false }))}
                      className="text-slate-400 hover:text-white p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <select
                  value={val}
                  onChange={(e) => {
                    setCustomVals((prev) => ({ ...prev, [categoryName]: e.target.value }));
                    setIsAiExtracted((prev) => ({ ...prev, [`custom_${categoryName}`]: false }));
                  }}
                  className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all ${
                    isExtracted 
                      ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                      : "bg-white/5 border border-white/10 text-slate-100"
                  }`}
                >
                  <option value="" className="bg-slate-900 text-slate-100">-- Tanpa {categoryName} --</option>
                  {options.map((opt) => (
                    <option key={opt} value={opt} className="bg-slate-900 text-slate-100">{opt}</option>
                  ))}
                </select>
                {isExtracted && (
                  <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                    <Sparkles className="w-3 h-3 text-indigo-400" /> Saran dari AI: <span className="underline font-bold">{val}</span>
                  </span>
                )}
              </div>
            );
          })}

          {/* Address */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
              Alamat Lengkap
            </label>
            <textarea
              placeholder="Jalan, Nomor Kantor, Kota, Kode Pos"
              rows={2}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setIsAiExtracted({ ...isAiExtracted, address: false });
              }}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all resize-none ${
                isAiExtracted.address 
                  ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                  : "bg-white/5 border border-white/10 text-white placeholder-white/30"
              }`}
            />
            {isAiExtracted.address && (
              <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Detail dari AI
              </span>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
              Catatan Khusus / Deskripsi Tambahan
            </label>
            <textarea
              placeholder="Catat di sini info lain seperti agenda kerja sama, sapaan favorit, atau info kartu yang tersisa."
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setIsAiExtracted({ ...isAiExtracted, notes: false });
              }}
              className={`w-full px-3.5 py-2 text-sm rounded-xl border focus:ring-2 focus:ring-emerald-450/10 focus:border-emerald-400 outline-none transition-all resize-none ${
                isAiExtracted.notes 
                  ? "bg-indigo-500/15 border-indigo-500/30 text-white"
                  : "bg-white/5 border border-white/10 text-white placeholder-white/30"
              }`}
            />
            {isAiExtracted.notes && (
              <span className="text-[10px] text-indigo-300 font-semibold mt-1 inline-flex items-center gap-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Hasil konversi AI
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Primary Action Row */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 font-semibold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs transition-colors cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          className="px-5 py-2 font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-500 rounded-xl text-xs shadow-lg shadow-emerald-400/10 transition-colors cursor-pointer"
        >
          {initialValues ? "Simpan Perubahan" : "Simpan ke Database"}
        </button>
      </div>
    </form>
  );
}
