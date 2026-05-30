import { useState } from "react";
import { Contact } from "../types";
import { Mail, Phone, MapPin, Globe, Calendar, Building, Briefcase, FileText, Edit2, Trash2, Copy, Check, Eye, ExternalLink, X } from "lucide-react";

interface ContactCardProps {
  key?: string;
  contact: Contact;
  onEdit: (contact: Contact) => void;
  onDelete: (contactId: string) => void;
}

export default function ContactCard({ contact, onEdit, onDelete }: ContactCardProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showImageModal, setShowImageModal] = useState(false);

  const copyToClipboard = (text: string, fieldName: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 1500);
  };

  const getPriorityBadgeColor = (prio: string) => {
    const p = prio?.toLowerCase() || "";
    if (p === "high" || p === "tinggi" || p === "penting") {
      return "bg-rose-500/20 text-rose-300 border-rose-500/30";
    }
    if (p === "medium" || p === "sedang") {
      return "bg-amber-500/20 text-amber-300 border-amber-500/30";
    }
    return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
  };

  const formatDate = (dateValue: any) => {
    if (!dateValue) return "";
    let d = dateValue;
    if (dateValue.toDate) {
      d = dateValue.toDate();
    } else if (typeof dateValue === 'string') {
      d = new Date(dateValue);
    }
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(d);
  };

  return (
    <div className="bg-white/5 rounded-2xl border border-white/10 backdrop-blur-md shadow-xl hover:shadow-2xl hover:border-white/20 transition-all p-5 flex flex-col justify-between relative group hover:bg-white/[0.08]">
      
      {/* Absolute Priority Tag on Corner */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5 font-sans">
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border ${getPriorityBadgeColor(contact.projectPriority)}`}>
          {contact.projectPriority || "Medium"}
        </span>
      </div>

      <div>
        {/* Header containing name & title */}
        <div className="flex items-start gap-3.5 pr-20">
          <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-emerald-400 font-bold text-lg select-none uppercase shadow-inner shrink-0 leading-none">
            {contact.name ? contact.name.substring(0, 2) : "K"}
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-white text-base leading-snug truncate hover:text-emerald-400 cursor-pointer" onClick={() => onEdit(contact)}>
              {contact.name}
            </h3>
            
            <div className="flex flex-col mt-0.5 space-y-0.5 text-xs text-slate-355">
              {contact.jobTitle && (
                <span className="flex items-center gap-1 font-medium text-slate-300 truncate">
                  <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                  {contact.jobTitle}
                </span>
              )}
              {contact.company && (
                <span className="flex items-center gap-1 text-slate-300 truncate font-semibold">
                  <Building className="w-3 h-3 text-slate-400 shrink-0" />
                  {contact.company}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Classification Labels */}
        <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-white/5 font-sans">
          {contact.industry && (
            <span className="px-2 py-0.5 bg-white/5 text-slate-200 border border-white/10 rounded text-[10px] font-medium max-w-[150px] truncate" title={`Sektor: ${contact.industry}`}>
              🏢 {contact.industry}
            </span>
          )}
          {contact.location && (
            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-300 border border-sky-500/20 rounded text-[10px] font-medium max-w-[150px] truncate" title={`Lokasi: ${contact.location}`}>
              📍 {contact.location}
            </span>
          )}
          {contact.customClassifications && Object.entries(contact.customClassifications).map(([cat, val]) => {
            if (!val) return null;
            return (
              <span key={cat} className="px-2 py-0.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded text-[10px] font-medium max-w-[150px] truncate" title={`${cat}: ${val}`}>
                🏷️ {val}
              </span>
            );
          })}
        </div>

        {/* Structured Info Contacts */}
        <div className="space-y-2.5 mt-4 text-xs">
          {/* Phone row */}
          {contact.phone && (
            <div className="flex items-center justify-between p-1.5 hover:bg-white/5 rounded-lg group/row transition-colors">
              <span className="flex items-center gap-2 text-slate-300 truncate">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-mono text-slate-200">{contact.phone}</span>
              </span>
              <button
                onClick={() => copyToClipboard(contact.phone, 'phone')}
                className="opacity-0 group-hover/row:opacity-100 p-1 hover:text-emerald-400 text-slate-405 transition-all cursor-pointer"
                title="Salin No. Telepon"
              >
                {copiedField === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}

          {/* Email row */}
          {contact.email && (
            <div className="flex items-center justify-between p-1.5 hover:bg-white/5 rounded-lg group/row transition-colors">
              <span className="flex items-center gap-2 text-slate-300 truncate">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-200 font-sans truncate">{contact.email}</span>
              </span>
              <button
                onClick={() => copyToClipboard(contact.email, 'email')}
                className="opacity-0 group-hover/row:opacity-100 p-1 hover:text-emerald-400 text-slate-405 transition-all cursor-pointer"
                title="Salin Alamat Surel"
              >
                {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}

          {/* Website row */}
          {contact.website && (
            <div className="flex items-center gap-2 p-1.5 text-slate-300">
              <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <a href={contact.website.startsWith('http') ? contact.website : `https://${contact.website}`} target="_blank" rel="noopener noreferrer" className="text-emerald-450 hover:text-emerald-400 hover:underline truncate flex items-center gap-0.5">
                {contact.website} <ExternalLink className="w-2.5 h-2.5 inline-block" />
              </a>
            </div>
          )}

          {/* Address row */}
          {contact.address && (
            <div className="flex items-start gap-2 p-1.5 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <p className="text-slate-300 leading-tight line-clamp-2" title={contact.address}>
                {contact.address}
              </p>
            </div>
          )}

          {/* Notes row */}
          {contact.notes && (
            <div className="p-2.5 bg-white/5 rounded-xl text-slate-400 flex items-start gap-1.5 border border-white/5 font-sans mt-3">
              <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed line-clamp-3 italic">
                {contact.notes}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Card photo indicator & actions footer */}
      <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>Dimasukkan {formatDate(contact.createdAt)}</span>
        </div>

        <div className="flex items-center gap-2">
          {contact.cardPhoto && (
            <button
              onClick={() => setShowImageModal(true)}
              className="p-1.5 hover:text-emerald-400 text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all cursor-pointer shadow-sm"
              title="Lihat Foto Kartu Nama"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => onEdit(contact)}
            className="p-1.5 hover:text-emerald-400 text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all cursor-pointer shadow-sm"
            title="Edit Kontak"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              if (confirm(`Apakah Anda yakin ingin menghapus kontak "${contact.name}"?`)) {
                onDelete(contact.id);
              }
            }}
            className="p-1.5 hover:text-rose-400 text-slate-350 hover:bg-rose-500/25 bg-white/5 border border-white/10 rounded-lg transition-all cursor-pointer shadow-sm"
            title="Hapus Kontak"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Click-to-expand Image Modal */}
      {showImageModal && contact.cardPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="relative bg-slate-900 border border-white/10 rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col backdrop-blur-3xl">
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-white text-sm">Foto Kartu Nama: {contact.name}</h4>
                <p className="text-[10px] text-slate-400 font-medium">{contact.company || "Tanpa Perusahaan"}</p>
              </div>
              <button
                onClick={() => setShowImageModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-slate-950 flex items-center justify-center min-h-[300px] max-h-[75vh]">
              <img
                src={contact.cardPhoto}
                alt={`Kartu Nama ${contact.name}`}
                className="max-h-[60vh] max-w-full object-contain shadow-2xl rounded-lg border border-white/5"
              />
            </div>
            <div className="p-4 border-t border-white/5 flex justify-end">
              <button
                onClick={() => setShowImageModal(false)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-950 text-xs font-bold rounded-xl transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
