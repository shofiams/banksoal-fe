/**
 * HALAMAN PENGUJIAN KUALITAS SOAL
 * --------------------------------
 * Revisi:
 *  1. Tampilkan pembahasan di panel soal
 *  2. Riwayat pengujian (semua hasil + draft)
 *  3. Simpan draft / lanjut nanti
 *  4. Edit rekap yang sudah selesai
 */

import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const BASE_URL = "http://localhost:8000/api/v1";

const ASPEK_NUMERIK = [
  { key: "kesesuaian_soal",           label: "Kesesuaian Soal",            desc: "Kesesuaian soal dengan materi/topik" },
  { key: "kebenaran_jawaban",         label: "Kebenaran Jawaban",           desc: "Kebenaran kunci jawaban yang dipilih" },
  { key: "kebenaran_pembahasan",      label: "Kebenaran Pembahasan",        desc: "Ketepatan & kelengkapan pembahasan" },
  { key: "kesesuaian_level_kognitif", label: "Kesesuaian Level Kognitif",   desc: "Kesesuaian level kognitif sistem vs evaluator" },
  { key: "konstruksi_soal",           label: "Konstruksi Soal",             desc: "Kelengkapan & kejelasan konstruksi soal" },
];

const LEVEL_OPTIONS = ["LOTS", "MOTS", "HOTS"];
const NILAI_OPTIONS = [1, 2, 3, 4];

// ── Utilitas ──────────────────────────────────────────────────

function Card({ children, className = "" }) {
  return <div className={`bg-white rounded-2xl shadow-md p-6 ${className}`}>{children}</div>;
}

function InputField({ label, value, onChange, placeholder, required }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3A2DB8] transition" />
    </div>
  );
}

function StepIndicator({ step }) {
  const steps = ["Biodata Penguji", "Evaluasi Soal", "Hasil"];
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {steps.map((s, i) => (
        <div key={i} className="flex items-center">
          <div className="flex flex-col items-center">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all
              ${i < step  ? "bg-[#3A2DB8] border-[#3A2DB8] text-white"
              : i === step ? "bg-white border-[#3A2DB8] text-[#3A2DB8]"
              : "bg-white border-gray-300 text-gray-400"}`}>
              {i < step ? "✓" : i + 1}
            </div>
            <span className={`text-[11px] mt-1 whitespace-nowrap font-medium
              ${i === step ? "text-[#3A2DB8]" : i < step ? "text-[#3A2DB8]" : "text-gray-400"}`}>
              {s}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-16 h-0.5 mb-5 mx-1 ${i < step ? "bg-[#3A2DB8]" : "bg-gray-200"}`} />
          )}
        </div>
      ))}
    </div>
  );
}

const lvlBadge = { LOTS: "bg-blue-100 text-blue-700", MOTS: "bg-yellow-100 text-yellow-700", HOTS: "bg-red-100 text-red-700" };

// ── Halaman Riwayat ────────────────────────────────────────────
function RiwayatPage({ onResume, onKembali }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  const fetchRiwayat = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/pengujian/riwayat`);
      const data = await res.json();
      setList(data);
    } catch (e) {
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRiwayat(); }, []);

  const hapus = async (id) => {
    if (!confirm("Hapus data pengujian ini?")) return;
    setDeleting(id);
    await fetch(`${BASE_URL}/pengujian/hapus/${id}`, { method: "DELETE" });
    setDeleting(null);
    fetchRiwayat();
  };

  const kategori = (p) => {
    if (!p && p !== 0) return { label: "Draft", color: "text-gray-500", bg: "bg-gray-100" };
    if (p >= 85) return { label: "Sangat Baik", color: "text-green-700", bg: "bg-green-100" };
    if (p >= 70) return { label: "Baik", color: "text-blue-700", bg: "bg-blue-100" };
    if (p >= 55) return { label: "Cukup", color: "text-yellow-700", bg: "bg-yellow-100" };
    return { label: "Kurang", color: "text-red-700", bg: "bg-red-100" };
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#3A2DB8]">Riwayat Pengujian</h2>
          <p className="text-sm text-gray-400">Semua sesi pengujian (selesai maupun draft)</p>
        </div>
        <button onClick={onKembali} className="px-4 py-2 border border-gray-300 text-gray-600 rounded-xl text-sm hover:bg-gray-50">
          ← Kembali
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Memuat riwayat...</div>
      ) : list.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-gray-500 font-medium">Belum ada riwayat pengujian</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map(p => {
            const kat = kategori(p.nilai_akhir_persen);
            const isDraft = p.status === "draft";
            const tgl = p.updated_at || p.created_at;
            const tglFmt = tgl ? new Date(tgl).toLocaleDateString("id-ID", { day:"2-digit", month:"short", year:"numeric" }) : "-";
            return (
              <Card key={p.id} className="border border-gray-100 hover:shadow-lg transition p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isDraft ? "bg-orange-100 text-orange-600" : "bg-green-100 text-green-700"}`}>
                        {isDraft ? "⏸ Draft" : "✓ Selesai"}
                      </span>
                      {!isDraft && (
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${kat.bg} ${kat.color}`}>
                          {p.nilai_akhir_persen}% — {kat.label}
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-gray-800 text-sm">{p.nama}</p>
                    <p className="text-xs text-gray-500">{p.pendidikan_terakhir} · {p.asal_sekolah} · {p.mata_pelajaran}</p>
                    {p.judul_soal && <p className="text-xs text-gray-400 mt-0.5 italic truncate max-w-md">📄 {p.judul_soal}</p>}
                    <p className="text-[11px] text-gray-300 mt-1">{tglFmt}</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    {isDraft && p.soal_snapshot && (
                      <button onClick={() => onResume(p)}
                        className="px-3 py-1.5 bg-[#3A2DB8] text-white text-xs font-semibold rounded-lg hover:opacity-90">
                        Lanjutkan →
                      </button>
                    )}
                    {!isDraft && (
                      <button onClick={() => onResume(p)}
                        className="px-3 py-1.5 bg-indigo-50 text-[#3A2DB8] text-xs font-semibold rounded-lg hover:bg-indigo-100 border border-indigo-200">
                        ✏ Edit Rekap
                      </button>
                    )}
                    <button onClick={() => hapus(p.id)} disabled={deleting === p.id}
                      className="px-3 py-1.5 bg-red-50 text-red-500 text-xs font-semibold rounded-lg hover:bg-red-100 border border-red-200 disabled:opacity-40">
                      {deleting === p.id ? "..." : "🗑"}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Step 1: Biodata ────────────────────────────────────────────
function StepBiodata({ penguji, onChange, onNext, soalList, judul }) {
  const isValid = penguji.nama && penguji.pendidikan_terakhir && penguji.asal_sekolah && penguji.mata_pelajaran;
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <Card className="border border-orange-200 bg-orange-50">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-orange-400 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-orange-700 mb-1">{judul}</p>
            <p className="text-xs text-orange-600 mb-2">{soalList.length} soal akan dievaluasi</p>
            <div className="flex flex-wrap gap-1.5">
              {soalList.map((s, i) => (
                <span key={i} className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${lvlBadge[s.tingkat_kognitif] || "bg-gray-100 text-gray-600"}`}>
                  D{i + 1} · {s.tingkat_kognitif}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold text-[#3A2DB8] mb-1">Biodata Penguji</h2>
        <p className="text-sm text-gray-500 mb-5">Isi identitas guru yang akan melakukan evaluasi soal ini.</p>
        <div className="space-y-4">
          <InputField label="Nama Lengkap" value={penguji.nama} onChange={v => onChange("nama", v)} placeholder="Nama lengkap penguji" required />
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Pendidikan Terakhir <span className="text-red-500">*</span></label>
            <select value={penguji.pendidikan_terakhir} onChange={e => onChange("pendidikan_terakhir", e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#3A2DB8] transition">
              <option value="">-- Pilih --</option>
              {["S1","S2","S3","D4","D3"].map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <InputField label="Asal Sekolah" value={penguji.asal_sekolah} onChange={v => onChange("asal_sekolah", v)} placeholder="Nama sekolah tempat mengajar" required />
          <InputField label="Mata Pelajaran yang Diampu" value={penguji.mata_pelajaran} onChange={v => onChange("mata_pelajaran", v)} placeholder="Contoh: Matematika, IPA, Bahasa Indonesia" required />
        </div>
        <div className="mt-6 flex justify-end">
          <button onClick={onNext} disabled={!isValid}
            className="px-8 py-2.5 bg-[#3A2DB8] text-white rounded-xl font-semibold text-sm hover:opacity-90 transition disabled:opacity-40">
            Mulai Evaluasi →
          </button>
        </div>
      </Card>
    </div>
  );
}

// ── Step 2: Evaluasi ───────────────────────────────────────────
function StepEvaluasi({ soalList, evalData, setEvalData, onNext, onBack, submitting, onSaveDraft, savingDraft, penguji, judul }) {
  const [current, setCurrent] = useState(0);
  const [showPembahasan, setShowPembahasan] = useState(false);
  const soal = soalList[current];

  const getValue = (key) => evalData[current]?.[key] ?? "";
  const setValue = (key, val) => {
    setEvalData(prev => ({
      ...prev,
      [current]: { ...(prev[current] || {}), [key]: val, kode_soal: `D${current+1}`, tingkat_kognitif: soal.tingkat_kognitif }
    }));
  };

  const isCurrentValid = () => {
    const d = evalData[current] || {};
    return ASPEK_NUMERIK.every(a => d[a.key]) && d.level_kognitif_evaluator;
  };

  const terisiCount = soalList.filter((_, i) => {
    const d = evalData[i] || {};
    return ASPEK_NUMERIK.every(a => d[a.key]) && d.level_kognitif_evaluator;
  }).length;

  const allValid = terisiCount === soalList.length;
  const totalSkorSoalIni = ASPEK_NUMERIK.reduce((s, a) => s + (Number(getValue(a.key)) || 0), 0);

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Progress */}
      <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-4">
        <div className="flex-1">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-500">Progress pengisian</span>
            <span className="font-bold text-[#3A2DB8]">{terisiCount} / {soalList.length} soal terisi</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#3A2DB8] rounded-full transition-all" style={{ width: `${Math.round((terisiCount/soalList.length)*100)}%` }} />
          </div>
        </div>
        <button onClick={onSaveDraft} disabled={savingDraft}
          className="px-4 py-2 border border-orange-300 text-orange-600 rounded-xl text-xs font-semibold hover:bg-orange-50 flex-shrink-0 disabled:opacity-40">
          {savingDraft ? "Menyimpan..." : "⏸ Simpan & Lanjut Nanti"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Sidebar navigasi */}
        <div className="col-span-1">
          <Card>
            <h3 className="text-sm font-bold text-gray-600 mb-3">Daftar Soal</h3>
            <div className="space-y-1 max-h-96 overflow-y-auto">
              {soalList.map((s, i) => {
                const d = evalData[i] || {};
                const isDone = ASPEK_NUMERIK.every(a => d[a.key]) && d.level_kognitif_evaluator;
                const skorSoal = ASPEK_NUMERIK.reduce((sum, a) => sum + (Number(d[a.key]) || 0), 0);
                return (
                  <button key={i} onClick={() => { setCurrent(i); setShowPembahasan(false); }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition
                      ${i === current ? "bg-[#3A2DB8] text-white" : isDone ? "bg-green-50 text-green-700 hover:bg-green-100" : "hover:bg-gray-50 text-gray-600"}`}>
                    <span className={`w-5 h-5 rounded-full border flex-shrink-0 flex items-center justify-center text-xs font-bold
                      ${i === current ? "border-white" : isDone ? "border-green-500 bg-green-500 text-white" : "border-gray-300"}`}>
                      {isDone && i !== current ? "✓" : i + 1}
                    </span>
                    <span className="flex-1 font-medium">D{i + 1}</span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0
                      ${i === current ? "bg-white/20 text-white" : lvlBadge[s.tingkat_kognitif] || "bg-gray-100 text-gray-500"}`}>
                      {s.tingkat_kognitif}
                    </span>
                    {isDone && i !== current && <span className="text-xs text-green-500 font-bold">{skorSoal}/20</span>}
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Panel evaluasi */}
        <div className="col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-0.5 rounded">D{current+1}</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${lvlBadge[soal.tingkat_kognitif] || ""}`}>{soal.tingkat_kognitif}</span>
              </div>
              <span className="text-xs text-gray-400">Skor: <strong className="text-[#3A2DB8]">{totalSkorSoalIni}/20</strong></span>
            </div>

            {/* Teks soal */}
            <div className="bg-gray-50 rounded-xl p-3 mb-2 text-sm text-gray-700 leading-relaxed max-h-28 overflow-y-auto border border-gray-100">
              {soal.text_soal}
            </div>

            {/* Pilihan jawaban */}
            <div className="mb-3 space-y-1">
              {(soal.pilihan || []).map((p, pi) => {
                const label = ["A","B","C","D","E"][pi];
                const hasLabel = /^[A-Ea-e][.)]/i.test((p.text||"").trimStart());
                const tampil = hasLabel ? p.text : `${label}. ${p.text}`;
                return (
                  <div key={pi} className={`text-xs px-3 py-1.5 rounded-lg border
                    ${p.is_correct ? "bg-green-50 border-green-300 text-green-700 font-semibold" : "bg-white border-gray-200 text-gray-500"}`}>
                    {tampil}
                    {p.is_correct && <span className="ml-2">✓ Jawaban benar</span>}
                  </div>
                );
              })}
            </div>

            {/* ★ PEMBAHASAN — BARU ★ */}
            {soal.pembahasan ? (
              <div className="mb-3">
                <button onClick={() => setShowPembahasan(v => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#3A2DB8] hover:underline">
                  <span>{showPembahasan ? "▾" : "▸"}</span>
                  {showPembahasan ? "Sembunyikan Pembahasan" : "Lihat Pembahasan"}
                </button>
                {showPembahasan && (
                  <div className="mt-2 bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800 leading-relaxed max-h-32 overflow-y-auto">
                    <span className="font-bold block mb-1">📖 Pembahasan:</span>
                    {soal.pembahasan}
                  </div>
                )}
              </div>
            ) : (
              <div className="mb-3 text-xs text-gray-400 italic">⚠ Pembahasan tidak tersedia untuk soal ini</div>
            )}

            {/* Aspek penilaian */}
            <div className="space-y-3 mb-4 border-t border-gray-100 pt-4">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Penilaian (skala 1–4)</p>
              {ASPEK_NUMERIK.map(aspek => (
                <div key={aspek.key} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-gray-700">{aspek.label}</div>
                    <div className="text-xs text-gray-400">{aspek.desc}</div>
                  </div>
                  <div className="flex gap-1.5">
                    {NILAI_OPTIONS.map(n => (
                      <button key={n} onClick={() => setValue(aspek.key, n)}
                        className={`w-9 h-9 rounded-lg text-sm font-bold border-2 transition
                          ${getValue(aspek.key) === n ? "bg-[#3A2DB8] border-[#3A2DB8] text-white" : "border-gray-200 text-gray-500 hover:border-[#3A2DB8]"}`}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Level kognitif evaluator */}
            <div className="border-t border-gray-100 pt-4 mb-4">
              <div className="text-sm font-semibold text-gray-700 mb-2">
                Level Kognitif Menurut Evaluator
                <span className="ml-2 text-xs text-gray-400">(sistem: {soal.tingkat_kognitif})</span>
              </div>
              <div className="flex gap-2">
                {LEVEL_OPTIONS.map(lv => (
                  <button key={lv} onClick={() => setValue("level_kognitif_evaluator", lv)}
                    className={`px-5 py-2 rounded-xl text-sm font-bold border-2 transition
                      ${getValue("level_kognitif_evaluator") === lv ? "bg-[#3A2DB8] border-[#3A2DB8] text-white" : "border-gray-200 text-gray-500 hover:border-[#3A2DB8]"}`}>
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            {/* Catatan */}
            <div className="mb-4">
              <label className="text-xs font-semibold text-gray-500 block mb-1">Catatan (opsional)</label>
              <textarea value={getValue("catatan")} onChange={e => setValue("catatan", e.target.value)}
                placeholder="Catatan tambahan..." rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-[#3A2DB8] resize-none" />
            </div>

            {/* Navigasi soal */}
            <div className="flex justify-between border-t border-gray-100 pt-3">
              <button onClick={() => { setCurrent(Math.max(current-1, 0)); setShowPembahasan(false); }} disabled={current === 0}
                className="px-4 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-30">← Sebelumnya</button>
              {current < soalList.length - 1 ? (
                <button onClick={() => { setCurrent(current+1); setShowPembahasan(false); }} disabled={!isCurrentValid()}
                  className="px-4 py-1.5 text-sm bg-[#3A2DB8] text-white rounded-lg hover:opacity-90 disabled:opacity-40">Berikutnya →</button>
              ) : (
                <span className="text-xs text-gray-400 self-center italic">Soal terakhir</span>
              )}
            </div>
          </Card>
        </div>
      </div>

      <div className="flex justify-between">
        <button onClick={onBack} className="px-6 py-2.5 border border-gray-300 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">← Kembali</button>
        <button onClick={onNext} disabled={!allValid || submitting}
          className="px-8 py-2.5 bg-green-500 text-white rounded-xl font-semibold text-sm hover:opacity-90 transition disabled:opacity-40">
          {submitting ? "Mengirim..." : `Submit Evaluasi (${terisiCount}/${soalList.length} terisi)`}
        </button>
      </div>
    </div>
  );
}

// ── Step 3: Hasil ──────────────────────────────────────────────
function StepHasil({ hasil, penguji, soalList, evalData, onReset, idPenguji, onEditRekap }) {
  const kategori = (p) => {
    if (p >= 85) return { label: "Sangat Baik", color: "text-green-600",  bg: "bg-green-50 border-green-200"   };
    if (p >= 70) return { label: "Baik",        color: "text-blue-600",   bg: "bg-blue-50 border-blue-200"     };
    if (p >= 55) return { label: "Cukup",       color: "text-yellow-600", bg: "bg-yellow-50 border-yellow-200" };
    return             { label: "Kurang",       color: "text-red-600",    bg: "bg-red-50 border-red-200"       };
  };
  const kat = kategori(hasil.nilai_akhir_persen);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Nilai akhir */}
      <Card className={`border-2 ${kat.bg} text-center`}>
        <div className="text-5xl font-black mb-1 text-[#3A2DB8]">{hasil.nilai_akhir_persen}%</div>
        <div className={`text-lg font-bold mb-2 ${kat.color}`}>{kat.label}</div>
        <p className="text-sm text-gray-500">
          Total skor: <strong>{hasil.total_skor_diperoleh}</strong> / <strong>{hasil.skor_maksimal}</strong>
          &nbsp;({hasil.jumlah_soal_dievaluasi} soal × 5 aspek × skor maks 4)
        </p>
        <p className="text-xs text-gray-400 mt-1">Rumus: (Total Skor Diperoleh / Skor Maksimal) × 100%</p>
      </Card>

      {/* Biodata */}
      <Card>
        <h3 className="font-bold text-gray-700 mb-3">Identitas Penguji</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[["Nama", penguji.nama], ["Pendidikan", penguji.pendidikan_terakhir], ["Sekolah", penguji.asal_sekolah], ["Mata Pelajaran", penguji.mata_pelajaran]].map(([k, v]) => (
            <div key={k} className="flex gap-1">
              <span className="text-gray-400 w-32 flex-shrink-0">{k}</span>
              <span className="font-medium text-gray-700">{v}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Tabel pengujian */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-700">Tabel Pengujian</h3>
          <button onClick={onEditRekap}
            className="px-4 py-1.5 text-xs font-semibold border border-[#3A2DB8] text-[#3A2DB8] rounded-lg hover:bg-indigo-50 transition">
            ✏ Edit Rekap
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#3A2DB8] text-white">
                {["Kode Soal","Kesesuaian Soal","Kebenaran Jawaban","Kebenaran Pembahasan","Level Kognitif Sistem","Level Kognitif Evaluator","Kesesuaian Level Kognitif","Konstruksi Soal","Total"].map(h => (
                  <th key={h} className="border border-indigo-700 px-2 py-2 text-center">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {soalList.map((s, i) => {
                const d = evalData[i] || {};
                const total = ASPEK_NUMERIK.reduce((sum, a) => sum + (Number(d[a.key]) || 0), 0);
                return (
                  <tr key={i} className="even:bg-gray-50">
                    <td className="border border-gray-200 px-2 py-1.5 text-center font-mono">D{i+1}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{d.kesesuaian_soal}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{d.kebenaran_jawaban}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{d.kebenaran_pembahasan}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{s.tingkat_kognitif}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{d.level_kognitif_evaluator}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{d.kesesuaian_level_kognitif}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center">{d.konstruksi_soal}</td>
                    <td className="border border-gray-200 px-2 py-1.5 text-center font-bold text-[#3A2DB8]">{total}</td>
                  </tr>
                );
              })}
              <tr className="bg-indigo-50 font-bold">
                <td className="border border-gray-300 px-2 py-2 text-center" colSpan={8}>Total Skor Diperoleh</td>
                <td className="border border-gray-300 px-2 py-2 text-center text-[#3A2DB8]">{hasil.total_skor_diperoleh}</td>
              </tr>
              <tr className="bg-indigo-50 font-bold">
                <td className="border border-gray-300 px-2 py-2 text-center" colSpan={8}>Skor Maksimal</td>
                <td className="border border-gray-300 px-2 py-2 text-center text-gray-600">{hasil.skor_maksimal}</td>
              </tr>
              <tr className="bg-[#3A2DB8] text-white font-bold">
                <td className="border border-indigo-700 px-2 py-2 text-center" colSpan={8}>Kualitas Soal (%)</td>
                <td className="border border-indigo-700 px-2 py-2 text-center">{hasil.nilai_akhir_persen}%</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-400 mt-2 italic">Kualitas Soal (%) = (Total Skor Diperoleh / Skor Maksimal) × 100%</p>
      </Card>

      {/* ── CATATAN PENGUJIAN ── */}
      {(() => {
        const catatanList = soalList
          .map((s, i) => ({ kode: `D${i + 1}`, catatan: (evalData[i] || {}).catatan }))
          .filter(c => c.catatan && c.catatan.trim() !== "");
        if (catatanList.length === 0) return null;
        return (
          <Card>
            <h3 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span className="text-lg">📝</span> Catatan Pengujian
            </h3>
            <div className="space-y-2">
              {catatanList.map(({ kode, catatan }) => (
                <div key={kode} className="flex gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                  <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-lg self-start mt-0.5 flex-shrink-0">
                    {kode}
                  </span>
                  <p className="text-sm text-gray-700 leading-relaxed">{catatan}</p>
                </div>
              ))}
            </div>
          </Card>
        );
      })()}

      <div className="flex justify-center gap-3">
        <button onClick={() => window.print()} className="px-6 py-2.5 border border-gray-300 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">
          🖨 Cetak
        </button>
        <button onClick={onReset} className="px-8 py-2.5 bg-[#3A2DB8] text-white rounded-xl font-semibold text-sm hover:opacity-90">
          Selesai
        </button>
      </div>
    </div>
  );
}

// ── Halaman Utama ──────────────────────────────────────────────
export default function PengujianPage() {
  const { state } = useLocation();
  const navigate  = useNavigate();

  // Soal bisa dari navigate state ATAU dari resume riwayat
  const [soalList,    setSoalList]    = useState(state?.soalList || []);
  const [judul,       setJudul]       = useState(state?.judul    || "Output Soal");
  const [step,        setStep]        = useState(0);
  // Jika dibuka dari Menu via tombol Riwayat, langsung tampilkan riwayat
  const [showRiwayat, setShowRiwayat] = useState(state?.bukaRiwayat === true);
  const [penguji,     setPenguji]     = useState({ nama: "", pendidikan_terakhir: "", asal_sekolah: "", mata_pelajaran: "" });
  const [evalData,    setEvalData]    = useState({});
  const [submitting,  setSubmitting]  = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [hasil,       setHasil]       = useState(null);
  const [error,       setError]       = useState(null);
  const [idPenguji,   setIdPenguji]   = useState(null);
  const [editMode,    setEditMode]    = useState(false);
  const [draftNotif,  setDraftNotif]  = useState(null); // notifikasi simpan draft

  const changePenguji = (key, val) => setPenguji(p => ({ ...p, [key]: val }));

  // Guard: harus lewat tombol Uji Soal (kecuali resume dari riwayat)
  if (!soalList || soalList.length === 0) {
    if (showRiwayat) {
      // tetap tampilkan riwayat
    } else {
      return (
        <div className="min-h-screen bg-[#F5F5FF] flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-md p-10 text-center max-w-sm">
            <div className="text-4xl mb-3">⚠️</div>
            <h2 className="text-lg font-bold text-gray-700 mb-2">Tidak ada soal</h2>
            <p className="text-sm text-gray-400 mb-5">Halaman ini harus diakses melalui tombol <strong>"Uji Soal"</strong> di halaman Output Soal.</p>
            <div className="flex gap-2 justify-center">
              <button onClick={() => navigate(-1)} className="px-6 py-2.5 bg-[#3A2DB8] text-white rounded-xl text-sm font-semibold hover:opacity-90">← Kembali</button>
              <button onClick={() => setShowRiwayat(true)} className="px-6 py-2.5 border border-[#3A2DB8] text-[#3A2DB8] rounded-xl text-sm font-semibold hover:bg-indigo-50">📋 Riwayat</button>
            </div>
          </div>
        </div>
      );
    }
  }

  // Resume dari riwayat
  const handleResume = (record) => {
    const snap = record.soal_snapshot || [];
    setSoalList(snap);
    setJudul(record.judul_soal || "Output Soal");
    setPenguji({
      nama: record.nama,
      pendidikan_terakhir: record.pendidikan_terakhir,
      asal_sekolah: record.asal_sekolah,
      mata_pelajaran: record.mata_pelajaran,
    });
    setIdPenguji(record.id);

    if (record.status === "draft") {
      // Resume draft — restore eval_draft dan last_step
      const draft = record.eval_draft || {};
      // eval_draft disimpan sebagai object { "0": {...}, "1": {...} }
      setEvalData(draft);
      setStep(record.last_step ?? 1);
      setEditMode(false);
    } else {
      // Edit rekap selesai — rebuild evalData dari evaluasi list (di-load dari rekap)
      setEditMode(true);
      loadRekapUntukEdit(record.id, snap);
      setStep(1);
    }
    setShowRiwayat(false);
  };

  const loadRekapUntukEdit = async (idP, snap) => {
    try {
      const res = await fetch(`${BASE_URL}/pengujian/rekap/${idP}`);
      const data = await res.json();
      // Rebuild evalData
      const rebuilt = {};
      (data.evaluasi || []).forEach((e, i) => {
        rebuilt[i] = {
          kode_soal: e.kode_soal,
          tingkat_kognitif: (snap[i]?.tingkat_kognitif) || e.level_kognitif_sistem,
          kesesuaian_soal: e.kesesuaian_soal,
          kebenaran_jawaban: e.kebenaran_jawaban,
          kebenaran_pembahasan: e.kebenaran_pembahasan,
          kesesuaian_level_kognitif: e.kesesuaian_level_kognitif,
          konstruksi_soal: e.konstruksi_soal,
          level_kognitif_evaluator: e.level_kognitif_evaluator,
          catatan: e.catatan,
        };
      });
      setEvalData(rebuilt);
    } catch {}
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    setError(null);
    try {
      const res = await fetch(`${BASE_URL}/pengujian/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          penguji,
          judul_soal: judul,
          soal_snapshot: soalList,
          eval_draft: evalData,
          last_step: step,
          id_penguji: idPenguji,
        }),
      });
      const data = await res.json();
      setIdPenguji(data.id_penguji);
      setDraftNotif({ id: data.id_penguji });
      setTimeout(() => setDraftNotif(null), 5000);
    } catch (e) {
      setError("Gagal menyimpan draft: " + e.message);
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const evaluasi_list = soalList.map((s, i) => {
        const d = evalData[i];
        return {
          id_soal:                    s.id || 0,
          kode_soal:                  `D${i+1}`,
          kesesuaian_soal:            Number(d.kesesuaian_soal),
          kebenaran_jawaban:          Number(d.kebenaran_jawaban),
          kebenaran_pembahasan:       Number(d.kebenaran_pembahasan),
          kesesuaian_level_kognitif:  Number(d.kesesuaian_level_kognitif),
          konstruksi_soal:            Number(d.konstruksi_soal),
          level_kognitif_sistem:      s.tingkat_kognitif,
          level_kognitif_evaluator:   d.level_kognitif_evaluator,
          catatan:                    d.catatan || null,
        };
      });

      let endpoint, method;
      if (editMode && idPenguji) {
        endpoint = `${BASE_URL}/pengujian/update/${idPenguji}`;
        method = "PUT";
      } else {
        endpoint = `${BASE_URL}/pengujian/submit`;
        method = "POST";
      }

      const body = editMode
        ? JSON.stringify({ evaluasi_list })
        : JSON.stringify({ penguji, evaluasi_list, judul_soal: judul, soal_snapshot: soalList });

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Gagal submit evaluasi");
      }
      const data = await res.json();
      setHasil(data);
      if (data.id_penguji) setIdPenguji(data.id_penguji);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (showRiwayat) {
    return (
      <div className="min-h-screen bg-[#F5F5FF]">
        <div className="bg-[#3A2DB8] text-white px-6 py-4 flex items-center justify-between shadow-md">
          <div>
            <h1 className="text-lg font-bold">Pengujian Kualitas Soal</h1>
            <p className="text-xs text-indigo-200">Modul validasi akademik</p>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 py-8">
          <RiwayatPage onResume={handleResume} onKembali={() => navigate("/")} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5FF]">
      <div className="bg-[#3A2DB8] text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div>
          <h1 className="text-lg font-bold">Pengujian Kualitas Soal</h1>
          <p className="text-xs text-indigo-200">
            {editMode ? "Mode Edit Rekap" : "Modul validasi akademik — tidak ditampilkan ke mitra"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowRiwayat(true)} className="text-xs text-indigo-200 hover:text-white border border-indigo-400 rounded-lg px-3 py-1.5 hover:border-white transition">
            📋 Riwayat Pengujian
          </button>
          <button onClick={() => navigate(-1)} className="text-xs text-indigo-200 hover:text-white underline">← Kembali ke Output Soal</button>
        </div>
      </div>

      {/* Notifikasi draft tersimpan */}
      {draftNotif && (
        <div className="fixed bottom-6 right-6 z-50 bg-white border border-green-300 rounded-2xl shadow-xl px-5 py-4 max-w-xs animate-bounce-once">
          <div className="flex items-start gap-3">
            <span className="text-2xl">✅</span>
            <div>
              <p className="text-sm font-bold text-green-700">Progres Tersimpan!</p>
              <p className="text-xs text-gray-500 mt-0.5">ID Sesi: <strong className="text-[#3A2DB8]">#{draftNotif.id}</strong></p>
              <p className="text-xs text-gray-400 mt-1">Lanjutkan kapan saja dari halaman <strong>Riwayat</strong>.</p>
            </div>
            <button onClick={() => setDraftNotif(null)} className="text-gray-300 hover:text-gray-500 text-lg leading-none ml-1">×</button>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-8">
        <StepIndicator step={step} />

        {error && (
          <div className="mb-4 bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-xl text-sm">⚠️ {error}</div>
        )}

        {step === 0 && <StepBiodata penguji={penguji} onChange={changePenguji} onNext={() => setStep(1)} soalList={soalList} judul={judul} />}
        {step === 1 && (
          <StepEvaluasi
            soalList={soalList} evalData={evalData} setEvalData={setEvalData}
            onBack={() => setStep(0)} onNext={handleSubmit} submitting={submitting}
            onSaveDraft={handleSaveDraft} savingDraft={savingDraft}
            penguji={penguji} judul={judul}
          />
        )}
        {step === 2 && hasil && (
          <StepHasil
            hasil={hasil} penguji={penguji} soalList={soalList} evalData={evalData}
            onReset={() => navigate(-1)} idPenguji={idPenguji}
            onEditRekap={() => { setEditMode(true); setStep(1); }}
          />
        )}
      </div>
    </div>
  );
}