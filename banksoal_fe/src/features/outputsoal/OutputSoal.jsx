import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../../components/layout/Navbar";
import DeleteModal from "./delete/DeleteModal.jsx";
import { saveSoal, deleteSoal } from "../../services/api";
import PipelineLogModal from "../../components/pipeline/PipelineLogModal";

const LEVELS = ["LOTS", "MOTS", "HOTS"];

// ── Toast Popup ────────────────────────────────────────────
function Toast({ message, type = "success", onClose }) {
  const isSuccess = type === "success";
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] animate-fade-in-down">
      <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border
        ${isSuccess
          ? "bg-white border-green-200"
          : "bg-white border-red-200"}`}>
        {/* Icon */}
        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
          ${isSuccess ? "bg-green-100" : "bg-red-100"}`}>
          {isSuccess ? (
            <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
            </svg>
          ) : (
            <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          )}
        </div>
        {/* Text */}
        <span className={`text-[14px] font-semibold ${isSuccess ? "text-gray-800" : "text-gray-800"}`}>
          {message}
        </span>
        {/* Close */}
        <button onClick={onClose} className="ml-2 text-gray-400 hover:text-gray-600 transition">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

function getPaginationItems(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i);
  const items = [0];
  const left  = Math.max(1, current - 1);
  const right = Math.min(total - 2, current + 1);
  if (left > 1)           items.push("...");
  for (let i = left; i <= right; i++) items.push(i);
  if (right < total - 2)  items.push("...");
  items.push(total - 1);
  return items;
}

async function downloadPDF(soals, judul) {
  if (!window.jspdf) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit:"mm", format:"a4" });
  const pageW=210, pageH=297, margin=15, maxW=pageW-margin*2;
  let y = margin;
  const BLUE=[58,45,184], GREEN=[34,197,94];
  const checkPage = (n=10) => { if (y+n > pageH-margin) { doc.addPage(); y=margin; } };
  const writeWrapped = (text, x, w, fs, color, bold=false) => {
    doc.setFontSize(fs); doc.setTextColor(...color); doc.setFont("helvetica",bold?"bold":"normal");
    const safe = String(text||"").replace(/[^\x00-\x7E]/g," ");
    const lines = doc.splitTextToSize(safe, w);
    lines.forEach(l => { checkPage(fs*0.45+1.5); doc.text(l, x, y); y+=fs*0.45+1.5; });
  };

  doc.setFillColor(...BLUE); doc.rect(0,0,pageW,24,"F");
  doc.setFontSize(13); doc.setTextColor(255,255,255); doc.setFont("helvetica","bold"); doc.text(judul, margin, 13);
  doc.setFontSize(8.5); doc.setFont("helvetica","normal");
  doc.text(`Total Soal: ${soals.length}  |  ${new Date().toLocaleDateString("id-ID",{day:"2-digit",month:"long",year:"numeric"})}`, margin, 21);
  y = 32;

  soals.forEach((soal, idx) => {
    checkPage(22);
    const lvlColors={LOTS:[59,130,246],MOTS:[234,179,8],HOTS:[239,68,68]};
    const lvlColor=lvlColors[soal.tingkat_kognitif]||BLUE;
    doc.setFillColor(...BLUE); doc.roundedRect(margin,y-4,maxW,9,2,2,"F");
    doc.setFontSize(10); doc.setTextColor(255,255,255); doc.setFont("helvetica","bold"); doc.text(`Soal ${idx+1}`, margin+3, y+2);
    doc.setFillColor(...lvlColor); doc.roundedRect(pageW-margin-20,y-3,20,7,2,2,"F");
    doc.setFontSize(8); doc.text(soal.tingkat_kognitif||"-", pageW-margin-10, y+1, {align:"center"});
    y+=9;
    writeWrapped(soal.text_soal, margin, maxW, 10, [30,30,30]);
    y+=2;
    const labels=["A","B","C","D","E"];
    (soal.pilihan||[]).forEach((p,pi) => {
      checkPage(8);
      const isBenar=p.is_correct;
      const teks=String(p.text||"").replace(/[^\x00-\x7E]/g," ");
      // Strip prefix label jika teks sudah diawali "A. ", "B. " dst (hindari double label)
      const hasLabel = /^[A-Ea-e][.)]/i.test(teks.trimStart());
      const fullTeks = hasLabel ? teks : `${labels[pi]??pi+1}. ${teks}`;
      const lines=doc.splitTextToSize(fullTeks, maxW-8);
      const rowH=lines.length*5.5+3;
      if (isBenar) { doc.setFillColor(220,252,231); doc.roundedRect(margin+2,y-4,maxW-4,rowH,1,1,"F"); doc.setTextColor(...GREEN); doc.setFont("helvetica","bold"); }
      else { doc.setTextColor(50,50,50); doc.setFont("helvetica","normal"); }
      doc.setFontSize(9.5);
      lines.forEach(l => { checkPage(6); doc.text(l, margin+5, y); y+=5.5; });
    });
    y+=4;
    const pemLines=doc.splitTextToSize(String(soal.pembahasan||"").replace(/[^\x00-\x7E]/g," "), maxW-8);
    const pemH=pemLines.length*5+11;
    checkPage(pemH);
    doc.setFillColor(245,245,255); doc.roundedRect(margin,y-4,maxW,pemH,2,2,"F");
    doc.setFontSize(8.5); doc.setTextColor(...BLUE); doc.setFont("helvetica","bold"); doc.text("Pembahasan:", margin+3, y+1.5);
    y+=7; doc.setTextColor(50,50,50); doc.setFont("helvetica","normal"); doc.setFontSize(9);
    pemLines.forEach(l => { checkPage(5); doc.text(l, margin+3, y); y+=5; });
    y+=8;
    if (idx < soals.length-1) { checkPage(5); doc.setDrawColor(210,210,210); doc.line(margin,y-3,pageW-margin,y-3); y+=4; }
  });

  const tp=doc.getNumberOfPages();
  for (let i=1;i<=tp;i++) {
    doc.setPage(i); doc.setFillColor(...BLUE); doc.rect(0,pageH-10,pageW,10,"F");
    doc.setFontSize(8); doc.setTextColor(255,255,255); doc.setFont("helvetica","normal");
    doc.text("Gypem Tools - Bank Soal AI", margin, pageH-3.5);
    doc.text(`Halaman ${i} / ${tp}`, pageW-margin, pageH-3.5, {align:"right"});
  }
  doc.save(`${judul.replace(/[^a-zA-Z0-9\s-]/g,"").replace(/\s+/g,"_")}_soal.pdf`);
}

function downloadCSV(soals, judul) {
  const labels = ["A","B","C","D","E"];
  const rows   = [["No","Soal","A","B","C","D","E","Kunci_Jawaban","Pembahasan","Level_Kognitif"]];

  soals.forEach((soal, idx) => {
    const pilihan = soal.pilihan || [];
    const kunci   = labels[pilihan.findIndex(p => p.is_correct)] || "";
    rows.push([
      idx + 1,
      `"${(soal.text_soal||"").replace(/"/g,'""')}"`,
      ...labels.map(l => {
        const p = pilihan[labels.indexOf(l)];
        return p ? `"${(p.text||"").replace(/"/g,'""')}"` : "";
      }),
      kunci,
      `"${(soal.pembahasan||"").replace(/"/g,'""')}"`,
      soal.tingkat_kognitif || "",
    ]);
  });

  const csv  = rows.map(r => r.join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `${judul.replace(/[^a-zA-Z0-9\s-]/g,"").replace(/\s+/g,"_")}_soal.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ════════════════════════════════════════════════════
const OutputSoal = () => {
  const { state }  = useLocation();
  const navigate   = useNavigate();
  const { soalList=[], id_topik, tipe, judul="Output Soal", isNewModulTopik, modulNama, topikNama, id_jenjang, jenjangNama, pipelineLog: initPipelineLog } = state||{};

  const [soals,        setSoals]        = useState(soalList);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [csvDownloading, setCsvDownloading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [saved,        setSaved]        = useState(false);
  const [downloading,  setDownloading]  = useState(false);
  const [isEditing,    setIsEditing]    = useState(false);
  const [editData,     setEditData]     = useState(null);
  const [editSnapshot, setEditSnapshot] = useState(null);
  const [showPipeline, setShowPipeline] = useState(false);

  // ── Toast state ──
  const [toast, setToast] = useState(null); // { message, type }

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const soal  = soals?.[currentIndex];
  const total = soals.length;
  const goTo  = (i) => { setCurrentIndex(i); setIsEditing(false); };

  const handleStartEdit = () => {
    const snapshot = JSON.parse(JSON.stringify(soal));
    setEditSnapshot(snapshot);
    setEditData(JSON.parse(JSON.stringify(soal)));
    setIsEditing(true);
  };

  const handleUndo = () => {
    setEditData(JSON.parse(JSON.stringify(editSnapshot)));
  };

  const handleDoneEdit = () => {
    setSoals(soals.map((s,i) => i===currentIndex ? editData : s));
    setSaved(false); setIsEditing(false); setEditData(null); setEditSnapshot(null);
  };

  const handleCancelEdit = () => {
    setIsEditing(false); setEditData(null); setEditSnapshot(null);
  };

  const handleEditField     = (f,v) => setEditData(p=>({...p,[f]:v}));
  const handleEditPilihan   = (i,v) => setEditData(p=>({...p,pilihan:p.pilihan.map((x,pi)=>pi===i?{...x,text:v}:x)}));
  const handleToggleCorrect = (i)   => setEditData(p=>({...p,pilihan:p.pilihan.map((x,pi)=>({...x,is_correct:pi===i}))}));

  const handleSave = async () => {
    setSaving(true);
    try {
      let finalTopikId = id_topik;
      if (tipe==="extract" && isNewModulTopik) {
        // Bangun payload: jika jenjang baru (tidak ada id_jenjang), kirim nama_jenjang
        const payload = {
          nama_modul: modulNama,
          nama_topik: topikNama,
        };
        if (id_jenjang) {
          payload.id_jenjang = id_jenjang;
        } else {
          payload.nama_jenjang = jenjangNama || "";
        }
        const res = await fetch("http://localhost:8000/api/v1/master/create-topik",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
        if (!res.ok) throw new Error("Gagal membuat modul/topik baru.");
        finalTopikId = (await res.json()).id_topik;
      }
      await saveSoal({id_topik:finalTopikId,tipe,soal_list:soals});
      setSaved(true);
      showToast("Soal berhasil disimpan!", "success");
    } catch(err) {
      showToast("Gagal menyimpan: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try { await downloadPDF(soals, judul); }
    catch(err) { showToast("Gagal membuat PDF: " + err.message, "error"); }
    finally { setDownloading(false); }
  };

  const handleDownloadCSV = () => {
    setCsvDownloading(true);
    try { downloadCSV(soals, judul); }
    finally { setTimeout(() => setCsvDownloading(false), 500); }
  };

  const handleConfirmDelete = async () => {
    if (soal?.id) { try { await deleteSoal(soal.id); } catch(_){} }
    const updated = soals.filter((_,i)=>i!==currentIndex);
    setSoals(updated); setCurrentIndex(Math.min(currentIndex,updated.length-1));
    setShowDeleteModal(false); setIsEditing(false);
    showToast("Soal berhasil dihapus!", "success");
  };

  if (!soal) return (
    <div className="h-screen flex items-center justify-center bg-[#3A2DB8]">
      <div className="bg-white rounded-xl p-10 text-center">
        <p className="text-gray-500 mb-4">Semua soal telah dihapus.</p>
        <button onClick={()=>navigate(-1)} className="bg-[#3A2DB8] text-white px-6 py-2 rounded-xl font-semibold">Kembali</button>
      </div>
    </div>
  );

  const displaySoal = isEditing ? editData : soal;
  const jawabans    = displaySoal.pilihan || [];
  const paginItems  = getPaginationItems(currentIndex, total);
  const hasChanges  = isEditing && JSON.stringify(editData) !== JSON.stringify(editSnapshot);

  return (
    <div className="h-screen overflow-hidden bg-[#3A2DB8] flex flex-col">

      {/* ── Toast Popup ── */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {showDeleteModal && (
        <DeleteModal
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={handleConfirmDelete}
        />
      )}
      {showPipeline && initPipelineLog && (
        <PipelineLogModal pipelineLog={initPipelineLog} tipe={tipe} onClose={()=>setShowPipeline(false)}/>
      )}

      <div className="px-5 pt-4 flex-shrink-0"><Navbar /></div>

      <div className="flex-1 px-5 pb-4 pt-3 overflow-hidden">
        <div className="bg-white rounded-xl h-full flex flex-col overflow-hidden">

          {/* HEADER */}
          <div className="flex justify-between items-center px-8 pt-5 pb-4 flex-shrink-0">
            <h1 className="text-[22px] font-semibold text-[#3A2DB8]">{judul}</h1>
            <div className="flex gap-3 items-center">
              {isEditing && (
                <div className="flex items-center gap-2 mr-2 border-r border-gray-200 pr-3">
                  <button onClick={handleUndo} disabled={!hasChanges} title="Undo semua perubahan"
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition
                      ${hasChanges
                        ? "border-amber-400 text-amber-600 hover:bg-amber-50"
                        : "border-gray-200 text-gray-300 cursor-not-allowed"}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"/>
                    </svg>
                    Undo
                  </button>
                  <button onClick={handleCancelEdit} title="Batalkan edit"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-300 text-gray-500 hover:bg-gray-50 transition">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                    Batal
                  </button>
                </div>
              )}
              {/* Pipeline Log dipindah ke floating button — hapus saat penyerahan ke mitra */}
              <button onClick={handleDownloadPDF} disabled={downloading||isEditing}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-[#3A2DB8] text-[#3A2DB8] text-sm font-medium hover:bg-[#3A2DB8] hover:text-white transition disabled:opacity-40">
                {downloading?"Membuat PDF...":(
                  <><svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3"/>
                  </svg>Download PDF</>
                )}
              </button>
              <button onClick={handleDownloadCSV} disabled={csvDownloading || isEditing}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-green-500 text-green-600 text-sm font-medium hover:bg-green-500 hover:text-white transition disabled:opacity-40">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                </svg>
                {csvDownloading ? "..." : "Export CSV"}
              </button>
              {/* TOMBOL UJI SOAL — hapus tombol ini saat penyerahan ke mitra */}
              <button
                onClick={() => navigate("/pengujian", { state: { soalList: soals, judul } })}
                disabled={isEditing}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-orange-400 text-orange-500 text-sm font-medium hover:bg-orange-400 hover:text-white transition disabled:opacity-40"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                Uji Soal
              </button>
              <button onClick={handleSave} disabled={saving||saved||isEditing}
                className="bg-[#3A2DB8] text-white px-5 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition disabled:opacity-40">
                {saved?"Tersimpan ✓":saving?"Menyimpan...":"Simpan"}
              </button>
            </div>
          </div>
          <div className="border-b border-[#3A2DB8] mx-8 flex-shrink-0"></div>

          {/* Edit mode indicator */}
          {isEditing && (
            <div className="mx-8 mt-3 bg-amber-50 border border-amber-300 text-amber-700 px-4 py-2 rounded-lg text-xs flex items-center gap-2 flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
              </svg>
              <span>Mode edit aktif — klik lingkaran untuk ganti jawaban benar, atau gunakan tombol <strong>Undo</strong> / <strong>Batal</strong> di kanan atas untuk membatalkan perubahan.</span>
            </div>
          )}

          {/* KONTEN */}
          <div className="flex-1 overflow-y-auto px-8 py-5 space-y-4">
            <div>
              <h2 className="font-semibold text-[15px] mb-2 text-gray-700">Pertanyaan</h2>
              {isEditing
                ? <textarea value={editData.text_soal} onChange={e=>handleEditField("text_soal",e.target.value)} rows={3}
                    className="w-full border border-[#3A2DB8] p-3 rounded-lg text-[14px] outline-none resize-none"/>
                : <div className="border border-gray-300 p-3 rounded-lg text-[14px] leading-relaxed">{displaySoal.text_soal}</div>
              }
            </div>

            <div>
              <h2 className="font-semibold text-[15px] mb-2 text-gray-700">Jawaban</h2>
              <div className="space-y-2">
                {jawabans.map((j,i)=>(
                  <div key={i} className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <button onClick={()=>handleToggleCorrect(i)}
                          className={`w-5 h-5 rounded-full border-2 flex-shrink-0 transition
                            ${editData.pilihan[i].is_correct?"bg-green-500 border-green-500":"border-gray-400 bg-white"}`}/>
                        <input type="text" value={editData.pilihan[i].text} onChange={e=>handleEditPilihan(i,e.target.value)}
                          className={`flex-1 p-2 rounded-lg border text-[14px] outline-none
                            ${editData.pilihan[i].is_correct?"border-green-500 bg-green-50":"border-gray-300"}`}/>
                      </>
                    ) : (
                      <div className={`flex-1 p-2 rounded-lg text-[14px] border
                        ${j.is_correct?"bg-green-500 text-white font-medium border-green-500":"bg-white border-gray-300"}`}>
                        {j.text}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-semibold text-[15px] mb-2 text-gray-700">Pembahasan</h2>
              {isEditing
                ? <textarea value={editData.pembahasan} onChange={e=>handleEditField("pembahasan",e.target.value)} rows={3}
                    className="w-full border border-[#3A2DB8] p-3 rounded-lg text-[14px] outline-none resize-none"/>
                : <div className="border border-gray-300 p-3 rounded-lg text-[14px] leading-relaxed">{displaySoal.pembahasan}</div>
              }
            </div>

            <div>
              <h2 className="font-semibold text-[15px] mb-2 text-gray-700">Level Kognitif</h2>
              {isEditing ? (
                <div className="flex gap-2">
                  {LEVELS.map(lvl=>(
                    <button key={lvl} onClick={()=>handleEditField("tingkat_kognitif",lvl)}
                      className={`px-5 py-1.5 rounded-lg font-medium text-[13px] border transition
                        ${editData.tingkat_kognitif===lvl?"bg-[#3A2DB8] text-white border-[#3A2DB8]":"border-gray-300 text-gray-500 hover:border-[#3A2DB8]"}`}>
                      {lvl}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="border border-[#3A2DB8] text-[#3A2DB8] px-5 py-1.5 rounded-lg font-medium text-[13px] inline-block">
                  {displaySoal.tingkat_kognitif}
                </span>
              )}
            </div>
          </div>

          {/* FOOTER */}
          <div className="border-t border-[#3A2DB8] mx-8 flex-shrink-0"></div>
          <div className="flex justify-between items-center px-8 py-3 flex-shrink-0">
            {/* Pagination */}
            <div className="flex items-center gap-1 mx-auto">
              <button onClick={()=>goTo(Math.max(currentIndex-1,0))} disabled={currentIndex===0}
                className="w-7 h-7 flex items-center justify-center rounded border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-40 text-sm">&lt;</button>
              {paginItems.map((item,i)=>
                item==="..." ? (
                  <span key={`e-${i}`} className="w-7 h-7 flex items-center justify-center text-gray-400 text-sm">...</span>
                ) : (
                  <button key={item} onClick={()=>goTo(item)}
                    className={`w-7 h-7 flex items-center justify-center rounded text-sm font-semibold
                      ${item===currentIndex?"bg-[#3A2DB8] text-white":"border border-gray-300 text-gray-500 hover:bg-gray-100"}`}>
                    {item+1}
                  </button>
                )
              )}
              <button onClick={()=>goTo(Math.min(currentIndex+1,total-1))} disabled={currentIndex===total-1}
                className="w-7 h-7 flex items-center justify-center rounded border border-gray-300 text-gray-500 hover:bg-gray-100 disabled:opacity-40 text-sm">&gt;</button>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <button onClick={handleDoneEdit} title="Simpan perubahan"
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-90" style={{backgroundColor:"#22C55E"}}>
                    <img src="/done.png" alt="Done" className="w-4 h-4"/>
                  </button>
                  <button disabled className="w-8 h-8 flex items-center justify-center rounded-lg opacity-40 cursor-not-allowed" style={{backgroundColor:"#A9A8B1"}}>
                    <img src="/edit.png" alt="Edit" className="w-4 h-4"/>
                  </button>
                  <button onClick={()=>setShowDeleteModal(true)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-90" style={{backgroundColor:"#E61F1F"}}>
                    <img src="/delete.png" alt="Delete" className="w-4 h-4"/>
                  </button>
                </>
              ) : (
                <>
                  <button disabled className="w-8 h-8 flex items-center justify-center rounded-lg opacity-40 cursor-not-allowed" style={{backgroundColor:"#A9A8B1"}}>
                    <img src="/done.png" alt="Done" className="w-4 h-4"/>
                  </button>
                  <button onClick={handleStartEdit} title="Edit soal"
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-90" style={{backgroundColor:"#FACC15"}}>
                    <img src="/edit.png" alt="Edit" className="w-4 h-4"/>
                  </button>
                  <button onClick={()=>setShowDeleteModal(true)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-90" style={{backgroundColor:"#E61F1F"}}>
                    <img src="/delete.png" alt="Delete" className="w-4 h-4"/>
                  </button>
                </>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ── Pipeline Log Floating Button — hapus saat penyerahan ke mitra ── */}
      {initPipelineLog && (
        <button
          onClick={() => !isEditing && setShowPipeline(true)}
          title="Pipeline Log"
          className={`fixed bottom-6 left-6 z-40 w-10 h-10 rounded-full shadow-lg flex items-center justify-center transition
            ${isEditing ? "opacity-30 cursor-not-allowed bg-purple-300" : "bg-purple-500 hover:bg-purple-600 cursor-pointer"}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0H3"/>
          </svg>
        </button>
      )}

      {/* ── CSS animasi toast ── */}
      <style>{`
        @keyframes fade-in-down {
          from { opacity: 0; transform: translate(-50%, -16px); }
          to   { opacity: 1; transform: translate(-50%, 0); }
        }
        .animate-fade-in-down {
          animation: fade-in-down 0.25s ease-out both;
        }
      `}</style>
    </div>
  );
};

export default OutputSoal;