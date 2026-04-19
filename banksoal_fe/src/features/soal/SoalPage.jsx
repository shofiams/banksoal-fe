import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import { deleteSoal } from "../../services/api";

// Ambil soal dari API
async function fetchSoal(params = {}) {
  const query = new URLSearchParams();
  if (params.topik_id) query.set("topik_id", params.topik_id);
  const res = await fetch(`http://localhost:8000/api/v1/soal/?${query}`);
  if (!res.ok) throw new Error("Gagal mengambil data soal");
  return res.json();
}
async function fetchMaster(endpoint) {
  const res = await fetch(`http://localhost:8000/api/v1/master/${endpoint}`);
  if (!res.ok) return [];
  return res.json();
}

const LEVEL_COLOR = {
  LOTS: "bg-blue-100 text-blue-700 border-blue-200",
  MOTS: "bg-yellow-100 text-yellow-700 border-yellow-200",
  HOTS: "bg-red-100 text-red-700 border-red-200",
};

// Jumlah soal per halaman yang tersedia
const PAGE_SIZE_OPTIONS = [10, 20, 50];

// ── Toast Notification ──────────────────────────────────────────
function Toast({ toast }) {
  if (!toast) return null;
  const styles = {
    success: "bg-green-500",
    error:   "bg-red-500",
    info:    "bg-[#3A2DB8]",
  };
  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl text-white text-sm font-medium
      ${styles[toast.type] || styles.info} transition-all duration-300`}>
      <span>{icons[toast.type] || "ℹ️"}</span>
      <span>{toast.message}</span>
    </div>
  );
}

// ── Modal Konfirmasi Hapus ──────────────────────────────────────
function ConfirmDeleteModal({ onCancel, onConfirm, loading }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl px-10 py-8 flex flex-col items-center gap-5 shadow-xl min-w-[320px]">
        <h2 className="text-[20px] font-medium text-gray-800">
          {loading ? "Menghapus soal..." : "Hapus soal ?"}
        </h2>
        {loading ? (
          <div className="flex items-center justify-center w-24 h-24">
            <div className="w-14 h-14 rounded-full border-4 border-gray-100 border-t-[#E61F1F] animate-spin"/>
          </div>
        ) : (
          <div className="w-24 h-24 rounded-full bg-red-50 flex items-center justify-center">
            <svg className="w-12 h-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </div>
        )}
        <p className="text-sm text-gray-500 text-center">Soal yang dihapus tidak dapat dikembalikan.</p>
        <div className="flex gap-4 mt-2">
          <button onClick={onCancel} disabled={loading}
            className="px-8 py-2 rounded-lg bg-[#3A2DB8] text-white text-[14px] font-semibold hover:opacity-90 transition disabled:opacity-40">
            Batal
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="px-8 py-2 rounded-lg bg-[#E61F1F] text-white text-[14px] font-semibold hover:opacity-90 transition disabled:opacity-40 min-w-[80px] flex items-center justify-center gap-2">
            {loading ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
            ) : null}
            Hapus
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Pagination Component ────────────────────────────────────────
function Pagination({ currentPage, totalPages, onPageChange, pageSize, onPageSizeChange, totalItems }) {
  const pages = [];
  const maxVisible = 5;

  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let end   = Math.min(totalPages, start + maxVisible - 1);
  if (end - start < maxVisible - 1) start = Math.max(1, end - maxVisible + 1);

  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="flex items-center justify-between px-8 py-3 border-t border-gray-100 flex-shrink-0">
      {/* Kiri: info & page size */}
      <div className="flex items-center gap-3 text-[13px] text-gray-500">
        <span>
          {totalItems === 0 ? "0 soal" : `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, totalItems)} dari ${totalItems} soal`}
        </span>
        <span className="text-gray-300">|</span>
        <span>Tampilkan</span>
        <select
          value={pageSize}
          onChange={e => { onPageSizeChange(Number(e.target.value)); onPageChange(1); }}
          className="border border-gray-300 rounded-md px-2 py-1 text-[13px] outline-none focus:border-[#3A2DB8]"
        >
          {PAGE_SIZE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <span>per halaman</span>
      </div>

      {/* Kanan: tombol halaman */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-[#3A2DB8] hover:text-[#3A2DB8] disabled:opacity-30 transition text-[13px]"
        >‹</button>

        {start > 1 && (
          <>
            <button onClick={() => onPageChange(1)} className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-[#3A2DB8] hover:text-[#3A2DB8] transition text-[13px]">1</button>
            {start > 2 && <span className="px-1 text-gray-400 text-[13px]">…</span>}
          </>
        )}

        {pages.map(p => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`w-8 h-8 flex items-center justify-center rounded-lg border text-[13px] transition
              ${p === currentPage
                ? "bg-[#3A2DB8] border-[#3A2DB8] text-white font-semibold"
                : "border-gray-200 text-gray-500 hover:border-[#3A2DB8] hover:text-[#3A2DB8]"
              }`}
          >{p}</button>
        ))}

        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="px-1 text-gray-400 text-[13px]">…</span>}
            <button onClick={() => onPageChange(totalPages)} className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-[#3A2DB8] hover:text-[#3A2DB8] transition text-[13px]">{totalPages}</button>
          </>
        )}

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages || totalPages === 0}
          className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-[#3A2DB8] hover:text-[#3A2DB8] disabled:opacity-30 transition text-[13px]"
        >›</button>
      </div>
    </div>
  );
}

export default function SoalPage() {
  const navigate = useNavigate();
  const [soalList,    setSoalList]    = useState([]);
  const [jenjangList, setJenjangList] = useState([]);
  const [modulList,   setModulList]   = useState([]);
  const [topikList,   setTopikList]   = useState([]);
  const [filterJenjang, setFilterJenjang] = useState("");
  const [filterModul,   setFilterModul]   = useState("");
  const [filterTopik,   setFilterTopik]   = useState("");
  const [filterLevel,   setFilterLevel]   = useState("");
  const [filterSearch,  setFilterSearch]  = useState("");
  const [loading,   setLoading]   = useState(true);
  const [preview,   setPreview]   = useState(null);
  const [deleting,  setDeleting]  = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast,     setToast]     = useState(null);

  // ── Pagination state ──
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize,    setPageSize]    = useState(10);

  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    Promise.all([fetchMaster("jenjang"), fetchMaster("modul"), fetchMaster("topik")])
      .then(([j, m, t]) => { setJenjangList(j); setModulList(m); setTopikList(t); });
    loadSoal();
  }, []);

  const loadSoal = async (topikId = "") => {
    setLoading(true);
    try {
      const data = await fetchSoal(topikId ? { topik_id: topikId } : {});
      setSoalList(data);
    } catch { setSoalList([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadSoal(filterTopik); }, [filterTopik]);

  // Reset ke halaman 1 setiap filter berubah
  useEffect(() => { setCurrentPage(1); }, [filterJenjang, filterModul, filterTopik, filterLevel, filterSearch]);

  // Filter client-side untuk jenjang, modul, level, search
  const filtered = soalList.filter(s => {
    const topik = topikList.find(t => t.id === s.id_topik);
    const modul = topik ? modulList.find(m => m.id === topik.id_modul) : null;
    const jenjang = topik ? jenjangList.find(j => j.id === topik.id_jenjang) : null;
    if (filterJenjang && (!jenjang || String(jenjang.id) !== filterJenjang)) return false;
    if (filterModul   && (!modul   || String(modul.id)   !== filterModul))   return false;
    if (filterLevel   && s.level_kognitif !== filterLevel) return false;
    if (filterSearch) {
      const q = filterSearch.toLowerCase();
      if (!s.pertanyaan?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  // ── Paginasi dari hasil filter ──
  const totalPages  = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage    = Math.min(currentPage, totalPages);
  const paginated   = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleDelete = async (soalId) => {
    setConfirmDelete(soalId);
  };

  const doDelete = async () => {
    const soalId = confirmDelete;
    setDeleting(soalId);
    try {
      // FIX: gunakan deleteSoal dari api.js agar konsisten dan sudah handle error
      await deleteSoal(soalId);
      setSoalList(prev => prev.filter(s => s.id !== soalId));
      if (preview?.id === soalId) setPreview(null);
      showToast("Soal berhasil dihapus.", "success");
    } catch {
      showToast("Gagal menghapus soal. Coba lagi.", "error");
    } finally {
      setDeleting(null);
      setConfirmDelete(null);
    }
  };

  // Export CSV dari soal yang sudah difilter (semua halaman)
  const handleExportCSV = () => {
    const rows = [["No","Soal","A","B","C","D","E","Kunci_Jawaban","Pembahasan","Level_Kognitif","Topik"]];
    filtered.forEach((s, idx) => {
      const opsi = s.opsi || [];
      const labels = ["A","B","C","D","E"];
      const kunci = opsi.find(o => o.kunci_jawaban)?.label || "";
      const topik = topikList.find(t => t.id === s.id_topik);
      rows.push([
        idx+1,
        `"${(s.pertanyaan||"").replace(/"/g,'""')}"`,
        ...labels.map(l => { const o = opsi.find(o => o.label === l); return o ? `"${(o.teks||"").replace(/"/g,'""')}"` : ""; }),
        kunci,
        `"${(s.pembahasan||"").replace(/"/g,'""')}"`,
        s.level_kognitif||"",
        topik?.nama||"",
      ]);
    });
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF"+csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a"); a.href = url;
    a.download = `bank_soal_${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const getTopikNama   = (id) => topikList.find(t=>t.id===id)?.nama  || "-";
  const getModulNama   = (id_topik) => { const t=topikList.find(t=>t.id===id_topik); return t?modulList.find(m=>m.id===t.id_modul)?.nama||"-":"-"; };
  const getJenjangNama = (id_topik) => { const t=topikList.find(t=>t.id===id_topik); return t?jenjangList.find(j=>j.id===t.id_jenjang)?.nama||"-":"-"; };

  return (
    <div className="h-screen overflow-hidden bg-[#3A2DB8] flex flex-col">
      <div className="px-5 pt-4 flex-shrink-0"><Navbar /></div>

      {/* Modal konfirmasi hapus */}
      {confirmDelete && (
        <ConfirmDeleteModal
          loading={deleting === confirmDelete}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={doDelete}
        />
      )}

      {/* Toast notifikasi */}
      <Toast toast={toast} />

      <div className="flex-1 px-5 pb-4 pt-3 overflow-hidden">
        <div className="bg-white rounded-xl h-full flex flex-col overflow-hidden">

          {/* HEADER */}
          <div className="flex justify-between items-center px-8 pt-5 pb-4 flex-shrink-0">
            <div>
              <h1 className="text-[22px] font-semibold text-[#3A2DB8]">Bank Soal</h1>
              <p className="text-gray-400 text-[13px] mt-0.5">Riwayat semua soal yang tersimpan di database</p>
            </div>
            <div className="flex gap-3">
              <button onClick={handleExportCSV} disabled={filtered.length===0}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-green-500 text-green-600 text-sm font-medium hover:bg-green-500 hover:text-white transition disabled:opacity-40">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3"/>
                </svg>
                Export CSV ({filtered.length})
              </button>
            </div>
          </div>
          <div className="border-b border-[#3A2DB8] mx-8 flex-shrink-0"></div>

          {/* FILTER BAR */}
          <div className="px-8 py-3 flex gap-3 flex-wrap flex-shrink-0 border-b border-gray-100">
            <input type="text" placeholder="Cari soal..." value={filterSearch} onChange={e=>setFilterSearch(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-[13px] outline-none w-48 focus:border-[#3A2DB8]"/>
            <select value={filterJenjang} onChange={e=>{setFilterJenjang(e.target.value);setFilterModul("");setFilterTopik("");}}
              className="border border-gray-300 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3A2DB8] text-gray-600">
              <option value="">Semua Jenjang</option>
              {jenjangList.map(j=><option key={j.id} value={j.id}>{j.nama}</option>)}
            </select>
            <select value={filterModul} onChange={e=>{setFilterModul(e.target.value);setFilterTopik("");}}
              className="border border-gray-300 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3A2DB8] text-gray-600">
              <option value="">Semua Modul</option>
              {modulList.map(m=><option key={m.id} value={m.id}>{m.nama}</option>)}
            </select>
            <select value={filterTopik} onChange={e=>setFilterTopik(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3A2DB8] text-gray-600">
              <option value="">Semua Topik</option>
              {topikList.map(t=><option key={t.id} value={t.id}>{t.nama}</option>)}
            </select>
            <select value={filterLevel} onChange={e=>setFilterLevel(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#3A2DB8] text-gray-600">
              <option value="">Semua Level</option>
              <option value="LOTS">LOTS</option>
              <option value="MOTS">MOTS</option>
              <option value="HOTS">HOTS</option>
            </select>
            {(filterJenjang||filterModul||filterTopik||filterLevel||filterSearch) && (
              <button onClick={()=>{setFilterJenjang("");setFilterModul("");setFilterTopik("");setFilterLevel("");setFilterSearch("");}}
                className="text-[13px] text-gray-400 hover:text-red-500 transition px-2">✕ Reset filter</button>
            )}
            <span className="ml-auto text-[13px] text-gray-400 self-center">{filtered.length} soal</span>
          </div>

          {/* CONTENT: tabel + preview side-by-side */}
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="flex-1 overflow-hidden flex">

              {/* TABEL */}
              <div className={`overflow-y-auto flex-1 ${preview ? "border-r border-gray-200" : ""}`}>
                {loading ? (
                  <div className="flex items-center justify-center h-40 text-gray-400 text-[14px]">Memuat soal...</div>
                ) : filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                    <svg className="w-12 h-12 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    <p className="text-[14px]">Belum ada soal ditemukan</p>
                  </div>
                ) : (
                  <table className="w-full text-[13px]">
                    <thead className="sticky top-0 bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left text-gray-500 font-semibold w-10">No</th>
                        <th className="px-4 py-3 text-left text-gray-500 font-semibold">Pertanyaan</th>
                        <th className="px-4 py-3 text-left text-gray-500 font-semibold">Topik</th>
                        <th className="px-4 py-3 text-left text-gray-500 font-semibold">Modul</th>
                        <th className="px-4 py-3 text-left text-gray-500 font-semibold">Level</th>
                        <th className="px-4 py-3 text-center text-gray-500 font-semibold w-20">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map((s, idx) => (
                        <tr key={s.id} onClick={()=>setPreview(preview?.id===s.id?null:s)}
                          className={`border-b border-gray-100 cursor-pointer transition-colors
                            ${preview?.id===s.id ? "bg-[#3A2DB8]/5 border-l-2 border-l-[#3A2DB8]" : "hover:bg-gray-50"}`}>
                          {/* Nomor urut global (bukan per halaman) */}
                          <td className="px-4 py-3 text-gray-400">{(safePage - 1) * pageSize + idx + 1}</td>
                          <td className="px-4 py-3 text-gray-700 max-w-xs">
                            <p className="line-clamp-2">{s.pertanyaan}</p>
                          </td>
                          <td className="px-4 py-3 text-gray-500">{getTopikNama(s.id_topik)}</td>
                          <td className="px-4 py-3 text-gray-500">{getModulNama(s.id_topik)}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${LEVEL_COLOR[s.level_kognitif]||"bg-gray-100 text-gray-600"}`}>
                              {s.level_kognitif}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center" onClick={e=>e.stopPropagation()}>
                            <button onClick={()=>handleDelete(s.id)} disabled={deleting===s.id}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:opacity-90 mx-auto disabled:opacity-40"
                              style={{backgroundColor:"#E61F1F"}}>
                              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                              </svg>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* PREVIEW PANEL */}
              {preview && (
                <div className="w-96 flex-shrink-0 overflow-y-auto p-5 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${LEVEL_COLOR[preview.level_kognitif]||""}`}>{preview.level_kognitif}</span>
                      <p className="text-[11px] text-gray-400 mt-1">{getJenjangNama(preview.id_topik)} · {getModulNama(preview.id_topik)} · {getTopikNama(preview.id_topik)}</p>
                    </div>
                    <button onClick={()=>setPreview(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-gray-500 mb-1">PERTANYAAN</p>
                    <p className="text-[13px] text-gray-700 leading-relaxed border border-gray-200 rounded-lg p-3">{preview.pertanyaan}</p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-gray-500 mb-2">PILIHAN JAWABAN</p>
                    <div className="space-y-1.5">
                      {(preview.opsi||[]).map((o,i)=>(
                        <div key={i} className={`px-3 py-2 rounded-lg text-[13px] border ${o.kunci_jawaban?"bg-green-500 text-white border-green-500 font-medium":"bg-white border-gray-200 text-gray-600"}`}>
                          {o.teks}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-gray-500 mb-1">PEMBAHASAN</p>
                    <p className="text-[13px] text-gray-600 leading-relaxed bg-indigo-50 border border-indigo-100 rounded-lg p-3">{preview.pembahasan}</p>
                  </div>
                </div>
              )}
            </div>

            {/* PAGINATION BAR — di bawah tabel, hanya tampil saat ada data */}
            {!loading && filtered.length > 0 && (
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
                totalItems={filtered.length}
              />
            )}
          </div>

        </div>
      </div>
    </div>
  );
}