import React, { useState, useRef } from "react";
import { Camera, Upload, RefreshCw, Sparkles, AlertCircle, X, Image as ImageIcon } from "lucide-react";

interface CameraCaptureProps {
  onExtractionComplete: (extractedContact: {
    name: string;
    email: string;
    phone: string;
    company: string;
    jobTitle: string;
    address: string;
    website: string;
    notes: string;
    suggestedIndustry: string;
    suggestedLocation: string;
    suggestedPriority: string;
    cardPhoto: string;
  }) => void;
  locations: string[];
  industries: string[];
}

export default function CameraCapture({ onExtractionComplete, locations, industries }: CameraCaptureProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState("Menyiapkan dokumen...");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Message rotation to keep the processing active and engaging
  const processingMessages = [
    "Membaca teks kartu nama...",
    "Menganalisis profil perusahaan...",
    "Mengekstrak kontak & surel...",
    "Mengkategorikan industri & lokasi...",
    "Merumuskan prioritas proyek tindak lanjut...",
    "Hampir selesai..."
  ];

  const startCamera = async () => {
    setError(null);
    setIsCapturing(true);
    setImageSrc(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setError("Gagal mengakses kamera. Silakan pilih opsi Unggah Foto di bawah ini.");
      setIsCapturing(false);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCapturing(false);
  };

  // Helper function to compress images using Canvas
  const compressImage = (base64Str: string, maxWidth = 800, maxHeight = 800, quality = 0.65): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(base64Str);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => {
        resolve(base64Str);
      };
    });
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        
        // Compress the image before setting state
        compressImage(dataUrl, 800, 800, 0.65).then((compressed) => {
          setImageSrc(compressed);
        });
        stopCamera();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const rawResult = reader.result;
          setLoading(true);
          setLoadingMsg("Mengompres berkas gambar...");
          compressImage(rawResult, 800, 800, 0.65)
            .then((compressed) => {
              setImageSrc(compressed);
            })
            .catch((err) => {
              console.error("Compression failed:", err);
              setImageSrc(rawResult);
            })
            .finally(() => {
              setLoading(false);
            });
        }
      };
      reader.onerror = () => {
        setError("Gagal membaca file foto.");
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerExtract = async () => {
    if (!imageSrc) return;
    setLoading(true);
    setError(null);
    
    // Rotate messages every 2.5s
    let msgIndex = 0;
    setLoadingMsg(processingMessages[0]);
    const interval = setInterval(() => {
      msgIndex = (msgIndex + 1) % processingMessages.length;
      setLoadingMsg(processingMessages[msgIndex]);
    }, 2500);

    try {
      // Extract base64 part
      const base64Parts = imageSrc.split(",");
      const mimeType = base64Parts[0].match(/:(.*?);/)?.[1] || "image/jpeg";
      const imageBase64 = base64Parts[1];

      const res = await fetch("/api/ocr-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageBase64, mimeType, locations, industries }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Error server: ${res.status}`);
      }

      const extracted = await res.json();
      onExtractionComplete({
        name: extracted.name || "",
        email: extracted.email || "",
        phone: extracted.phone || "",
        company: extracted.company || "",
        jobTitle: extracted.jobTitle || "",
        address: extracted.address || "",
        website: extracted.website || "",
        notes: extracted.notes || "",
        suggestedIndustry: extracted.suggestedIndustry || "",
        suggestedLocation: extracted.suggestedLocation || "",
        suggestedPriority: extracted.suggestedPriority || "Medium",
        cardPhoto: imageSrc,
      });

      // Reset image preview state after extraction transitions down
      setImageSrc(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Gagal mengolah kartu nama. Pastikan kunci API sudah benar di Secrets.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/5 rounded-2xl border border-white/10 backdrop-blur-md shadow-2xl p-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-white/10 gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2 font-display">
            <Sparkles className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
            Ambil Foto / Pindai Kartu Nama
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Gunakan kamera perangkat Anda atau unggah berkas gambar kartu nama untuk diekstrak otomatis menggunakan kecerdasan buatan.
          </p>
        </div>
        
        <div className="flex items-center gap-2.5 shrink-0">
          {!isCapturing && (
            <button
              onClick={startCamera}
              className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-white/5 border border-white/10 hover:bg-white/10 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <Camera className="w-4 h-4 text-slate-300" />
              Gunakan Kamera
            </button>
          )}

          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 text-xs font-bold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-550/25 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
          >
            <Upload className="w-4 h-4" />
            Unggah Berkas
          </button>
          
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />
        </div>
      </div>

      {error && (
        <div className="bg-amber-500/15 border border-amber-500/25 text-amber-305 rounded-xl p-3.5 text-xs mb-5 flex items-start gap-2 animate-shake">
          <AlertCircle className="w-4.5 h-4.5 shrink-0 text-amber-400 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      {/* Cam Session */}
      {isCapturing && (
        <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-white/10 flex flex-col items-center shadow-inner">
          <video
            ref={videoRef}
            className="w-full max-h-[350px] object-cover"
            playsInline
            muted
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-5 flex justify-between items-center">
            <button
              onClick={stopCamera}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 border border-white/10 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" /> Batal
            </button>
            <button
              onClick={capturePhoto}
              className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-emerald-400/20"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              Ambil Gambar
            </button>
            <div className="w-10 h-6" /> {/* Spacer */}
          </div>
        </div>
      )}

      {/* Show Image Preview */}
      {imageSrc && !isCapturing && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white/[0.02] border border-white/5 rounded-2xl p-5">
          <div className="relative aspect-[3/2] flex items-center justify-center bg-slate-950 rounded-xl overflow-hidden border border-white/10 group shadow-md">
            <img
              src={imageSrc}
              alt="Preview kartu nama"
              className="max-h-full max-w-full object-contain"
            />
            <button
              onClick={() => setImageSrc(null)}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/90 transition-colors"
              title="Hapus foto"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col justify-center">
            <h3 className="font-bold text-white text-sm font-display">Pratinjau Foto Kartu Nama</h3>
            <p className="text-xs text-slate-400 mt-1 mb-5 leading-relaxed">
              Foto kartu nama Anda telah siap diunggah. Kami akan memproses tulisan, logo, dan informasi serta menyusun klasifikasinya secara instan dengan asisten AI Gemini.
            </p>

            <button
              onClick={triggerExtract}
              disabled={loading}
              className="w-full py-2.5 px-4 font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-500 disabled:bg-slate-400 disabled:text-slate-600 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-400/10 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-slate-950" />
                  <span className="truncate">{loadingMsg}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4.5 h-4.5 text-slate-950 fill-slate-950/20 animate-bounce" />
                  <span>Mulai Ekstraksi AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Empty State visual when nothing selected/capturing */}
      {!imageSrc && !isCapturing && (
        <div className="flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-2xl py-12 px-6 bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
          <div className="p-3 bg-white/5 text-slate-350 border border-white/10 rounded-full mb-3 shadow-inner">
            <ImageIcon className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-200 text-sm font-display">Belum Ada Gambar Kartu Nama</h3>
          <p className="text-xs text-slate-400 max-w-xs text-center mt-1.5 leading-relaxed">
            Gunakan tombol kamera atau unggah berkas gambar secara manual di atas untuk mengekstrak data bisnis kartu nama secara instan.
          </p>
        </div>
      )}
    </div>
  );
}
