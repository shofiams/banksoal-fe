import { useState, useEffect } from "react";
import Navbar from "../../components/layout/Navbar";
import { useNavigate } from "react-router-dom";

const BASE_URL = "http://localhost:8000/api/v1";

// ── Loading overlay saat pindah halaman ──
function LoadingOverlay({ label }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#3A2DB8]/90 backdrop-blur-sm">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border-4 border-white/20"></div>
        <div className="absolute inset-0 rounded-full border-4 border-t-white border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
      </div>
      <p className="mt-5 text-white text-[18px] font-semibold tracking-wide animate-pulse">{label}</p>
      <p className="mt-1 text-white/60 text-[13px]">Mohon tunggu sebentar...</p>
    </div>
  );
}

// ── PENGUJIAN BANNER — hapus komponen ini saat penyerahan ke mitra ──
function PengujianBanner({ navigate }) {
  const [draftCount, setDraftCount] = useState(0);
  const [selesaiCount, setSelesaiCount] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(`${BASE_URL}/pengujian/riwayat`)
      .then(r => r.json())
      .then(data => {
        setDraftCount(data.filter(p => p.status === "draft").length);
        setSelesaiCount(data.filter(p => p.status === "selesai").length);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  if (!loaded) return null;

  return (
    <div className="mt-8 flex justify-center">
      <button
        onClick={() => navigate("/pengujian", { state: { bukaRiwayat: true } })}
        className="flex items-center gap-3 px-6 py-3 bg-white/90 border border-indigo-200 rounded-2xl shadow hover:shadow-md hover:bg-white transition"
      >
        <span className="text-2xl">📋</span>
        <div className="text-left">
          <p className="text-sm font-bold text-[#3A2DB8]">Riwayat Pengujian Soal</p>
          <p className="text-xs text-gray-500">
            {draftCount > 0
              ? `${draftCount} draft belum selesai · ${selesaiCount} sesi selesai`
              : selesaiCount > 0
              ? `${selesaiCount} sesi pengujian tersimpan`
              : "Belum ada riwayat pengujian"}
          </p>
        </div>
        {draftCount > 0 && (
          <span className="ml-1 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            {draftCount} Draft
          </span>
        )}
        <span className="text-gray-400 text-sm">→</span>
      </button>
    </div>
  );
}
// ── END PENGUJIAN BANNER ──

export default function MenuPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(null);

  const handleNav = (target) => {
    setLoading(target);
    setTimeout(() => navigate(`/${target}`), 800);
  };

  return (
    <div className="h-screen overflow-hidden bg-[#3A2DB8] flex flex-col">
      {loading && (
        <LoadingOverlay label={loading === "recreate" ? "Memuat AI Recreate..." : "Memuat AI Extract..."} />
      )}

      <div className="px-5 pt-4 flex-shrink-0">
        <Navbar />
      </div>

      <div className="flex-1 px-5 pb-4 pt-3 overflow-hidden">
        <div
          className="w-full h-full rounded-xl bg-cover bg-center flex flex-col items-center justify-center"
          style={{ backgroundImage: "url('/bg-overlay.png')" }}
        >
          <div className="flex flex-col items-center">
            <div className="inline-block text-center">
              <h1 className="text-[42px] font-semibold text-[#3A2DB8]">Mulai Buat Soal Baru !</h1>
              <div className="relative mt-1">
                <div className="h-[3px] bg-[#3A2DB8] w-full"></div>
                <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-3 h-3 bg-[#3A2DB8] rotate-45"></div>
                <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-3 h-3 bg-[#3A2DB8] rotate-45"></div>
              </div>
            </div>
            <p className="mt-3 text-[#64748B] text-[18px]">Ciptakan Soal baru dengan Mudah !</p>
          </div>

          <div className="mt-16 flex justify-center gap-20">
            <button
              onClick={() => handleNav("recreate")}
              disabled={!!loading}
              className="w-[260px] h-[90px] rounded-xl text-white text-[28px] font-semibold
                         bg-gradient-to-r from-[#2563EB] to-[#3A2DB8]
                         shadow-lg hover:scale-105 transition duration-300 disabled:opacity-70 disabled:scale-100"
            >
              {loading === "recreate" ? (
                <span className="flex items-center justify-center gap-3">
                  <svg className="animate-spin w-6 h-6" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Loading...
                </span>
              ) : "Variasi Soal"}
            </button>

            <button
              onClick={() => handleNav("extract")}
              disabled={!!loading}
              className="w-[260px] h-[90px] rounded-xl text-white text-[28px] font-semibold
                         bg-gradient-to-r from-[#2563EB] to-[#3A2DB8]
                         shadow-lg hover:scale-105 transition duration-300 disabled:opacity-70 disabled:scale-100"
            >
              {loading === "extract" ? (
                <span className="flex items-center justify-center gap-3">
                  <svg className="animate-spin w-6 h-6" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Loading...
                </span>
              ) : "Soal dari Materi"}
            </button>
          </div>

          {/* PENGUJIAN BANNER — hapus baris ini saat penyerahan ke mitra */}
          <PengujianBanner navigate={navigate} />
          {/* END PENGUJIAN BANNER */}

        </div>
      </div>
    </div>
  );
}