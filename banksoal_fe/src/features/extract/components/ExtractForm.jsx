import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import LevelSelector from "./LevelSelector";
import { getJenjang, getModul, getTopik, fullGenerateExtract } from "../../../services/api";
import PipelineLogModal from "../../../components/pipeline/PipelineLogModal";

// Step-step yang ditampilkan di overlay (urutan sesuai proses)
const EXTRACT_STEPS = [
  { key: "parse",    label: "Parsing dokumen (PDF/DOCX)..." },
  { key: "preproc",  label: "Pre-processing & filtering teks..." },
  { key: "chunk",    label: "Chunking dokumen menjadi potongan..." },
  { key: "embed",    label: "Embedding chunk ke vektor (IndoBERT)..." },
  { key: "vectordb", label: "Membangun Vector DB (FAISS)..." },
  { key: "query",    label: "Query Builder & Embedding query..." },
  { key: "search",   label: "Semantic Search & Retrieval..." },
  { key: "generate", label: "AI Gemini membuat soal..." },
  { key: "validate", label: "Validasi & finalisasi soal..." },
];

// ── Toast Notification ──────────────────────────────────────────
function Toast({ toast, onClose }) {
  if (!toast) return null;
  const styles = {
    success: "bg-green-500",
    error:   "bg-red-500",
    warning: "bg-orange-500",
    info:    "bg-[#3A2DB8]",
  };
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  return (
    <div
      className={`fixed bottom-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-xl shadow-2xl text-white text-sm font-medium max-w-sm
        ${styles[toast.type] || styles.info} transition-all duration-300`}
    >
      <span className="text-lg flex-shrink-0 mt-0.5">{icons[toast.type] || "ℹ️"}</span>
      <div className="flex-1">
        {toast.title && <p className="font-semibold mb-0.5">{toast.title}</p>}
        <p className={toast.title ? "text-xs opacity-90" : ""}>{toast.message}</p>
      </div>
      <button onClick={onClose} className="text-white/70 hover:text-white text-lg leading-none ml-1 flex-shrink-0">×</button>
    </div>
  );
}

function GeneratingOverlay({ currentStepIndex }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#3A2DB8]/95 backdrop-blur-sm">
      <div className="relative w-28 h-28 mb-8">
        <div className="absolute inset-0 rounded-full border-4 border-white/10 animate-ping"></div>
        <div className="absolute inset-2 rounded-full border-4 border-white/20"></div>
        <div className="absolute inset-2 rounded-full border-4 border-t-white border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/>
          </svg>
        </div>
      </div>
      <h2 className="text-white text-[22px] font-semibold mb-2">AI Sedang Bekerja</h2>
      <p className="text-white/70 text-[14px] mb-8">Proses ini membutuhkan beberapa saat</p>
      <div className="bg-white/10 rounded-xl px-8 py-5 w-96 space-y-2.5 max-h-80 overflow-y-auto">
        {EXTRACT_STEPS.map((s, i) => (
          <div key={i} className={`flex items-center gap-3 transition-all duration-500 ${i <= currentStepIndex ? "opacity-100" : "opacity-30"}`}>
            <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
              i < currentStepIndex ? "bg-green-400" : i === currentStepIndex ? "bg-white animate-pulse" : "bg-white/30"
            }`}>
              {i < currentStepIndex
                ? <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                : <div className={`w-2 h-2 rounded-full ${i === currentStepIndex ? "bg-[#3A2DB8]" : "bg-white/50"}`}></div>
              }
            </div>
            <span className={`text-[12px] ${i <= currentStepIndex ? "text-white" : "text-white/40"}`}>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ComboSelectField({ label, options, placeholder, value, onChange, disabled=false }) {
  const [open,setOpen]=useState(false); const [inputText,setInputText]=useState(""); const ref=useRef(null);
  useEffect(()=>{ const f=options.find(o=>o.value===value); setInputText(f?f.label:(typeof value==="string"?value:"")); },[value,options]);
  useEffect(()=>{ const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false);}; document.addEventListener("mousedown",h); return()=>document.removeEventListener("mousedown",h); },[]);
  const filtered=options.filter(o=>o.label.toLowerCase().includes(inputText.toLowerCase()));
  const isNew=inputText&&!options.find(o=>o.label.toLowerCase()===inputText.toLowerCase());
  return(
    <div className="flex-1">
      <label className="text-[#3A2DB8] font-semibold text-[13px]">{label}</label>
      <div className="relative w-full mt-2" ref={ref}>
        <div className={`flex items-center w-full border rounded-lg bg-white px-3 ${disabled?"opacity-50":""} ${inputText?"border-[#3A2DB8]":"border-gray-300"}`}>
          <input type="text" placeholder={placeholder} value={inputText} disabled={disabled}
            onChange={e=>{setInputText(e.target.value);setOpen(true);onChange({isNew:true,nama:e.target.value,value:null});}}
            onFocus={()=>!disabled&&setOpen(true)}
            className="flex-1 py-2.5 outline-none text-[#3A2DB8] placeholder-gray-400 bg-transparent text-[13px] disabled:cursor-not-allowed"/>
          {isNew&&inputText&&<span className="text-xs text-orange-500 font-medium whitespace-nowrap ml-1">+ Baru</span>}
          <img src="/arrow.png" alt="" className="ml-1 pointer-events-none w-4" onClick={()=>!disabled&&setOpen(!open)}/>
        </div>
        {open&&(
          <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-b-lg shadow-md -mt-[1px] max-h-44 overflow-y-auto">
            {filtered.length>0?filtered.map(opt=>(
              <div key={opt.value} onClick={()=>{setInputText(opt.label);onChange({isNew:false,nama:opt.nama,value:opt.value});setOpen(false);}}
                className="px-3 py-2.5 text-gray-500 hover:bg-gray-50 cursor-pointer text-[13px]">{opt.label}</div>
            )):<div className="px-3 py-2.5 text-orange-500 text-[13px]">"{inputText}" akan dibuat sebagai data baru</div>}
          </div>
        )}
      </div>
    </div>
  );
}

function normalizeSoalExtract(soal, level) {
  return {
    text_soal:        soal.soal       || soal.text_soal || "",
    pembahasan:       soal.pembahasan || "",
    tingkat_kognitif: soal.level_kognitif || soal.tingkat_kognitif || level,
    sub_level:        soal.sub_level  || null,
    pilihan: (soal.opsi || soal.pilihan || []).map(o => ({
      text:       o.teks || o.text || "",
      is_correct: o.benar ?? o.is_correct ?? false,
    })),
  };
}

export default function ExtractForm({uploadedFile}){
  const navigate=useNavigate();
  const [jenjangList,setJenjangList]=useState([]); const [modulList,setModulList]=useState([]); const [topikList,setTopikList]=useState([]);
  const [jenjangData,setJenjangData]=useState(null); const [modulData,setModulData]=useState(null); const [topikData,setTopikData]=useState(null);
  const [jumlahSoal,setJumlahSoal]=useState("");
  const [distribusi,setDistribusi]=useState({C1:0,C2:0,C3:0,C4:0,C5:0,C6:0});
  const [generating,setGenerating]=useState(false); const [error,setError]=useState(null);
  const [currentStep, setCurrentStep]=useState(0);
  const [pipelineLog, setPipelineLog]=useState(null);
  const [showPipeline, setShowPipeline]=useState(false);
  // FIX: state toast untuk alert distribusi
  const [toast, setToast]=useState(null);

  const showToast = (message, type = "warning", title = null) => {
    setToast({ message, type, title });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(()=>{
    getJenjang().then(d=>setJenjangList(d.map(j=>({value:j.id,label:j.nama,nama:j.nama})))).catch(()=>{});
    getModul().then(d=>setModulList(d.map(m=>({value:m.id,label:m.nama,nama:m.nama})))).catch(()=>{});
  },[]);
  useEffect(()=>{ setTopikData(null);setTopikList([]); if(modulData?.value){getTopik(jenjangData?.value,modulData.value).then(d=>setTopikList(d.map(t=>({value:t.id,label:t.nama,nama:t.nama})))).catch(()=>{});} },[modulData?.value,jenjangData?.value]);

  const handleGenerate=async()=>{
    setError(null);
    if(!uploadedFile){setError("Upload file PDF/DOCX terlebih dahulu.");return;}
    if(!jenjangData?.nama){setError("Harap isi Jenjang.");return;}
    if(!modulData?.nama){setError("Harap isi Modul.");return;}
    if(!topikData?.nama){setError("Harap isi Topik.");return;}
    if(!jumlahSoal||Number(jumlahSoal)<=0){setError("Harap isi jumlah soal.");return;}

    const totalDist = Object.values(distribusi).reduce((s, v) => s + (Number(v)||0), 0);
    // FIX: tampilkan toast (tidak perlu scroll ke atas) saat distribusi tidak sesuai
    if(totalDist===0){
      showToast("Harap atur distribusi level kognitif sebelum melanjutkan.", "warning", "Distribusi Belum Diisi");
      return;
    }
    if(totalDist!==Number(jumlahSoal)){
      showToast(
        `Total distribusi (${totalDist} soal) tidak sama dengan jumlah soal yang diminta (${jumlahSoal} soal). Sesuaikan agar keduanya sama.`,
        "warning",
        "Distribusi Tidak Sesuai"
      );
      return;
    }

    setGenerating(true);
    setCurrentStep(0);

    // Animasi step berjalan sementara proses berlangsung
    const stepTimer = setInterval(() => {
      setCurrentStep(prev => prev < EXTRACT_STEPS.length - 2 ? prev + 1 : prev);
    }, 1800);

    try{
      const result=await fullGenerateExtract(uploadedFile, {
        modul:      modulData.nama,
        topik:      topikData.nama,
        jumlah_soal: Number(jumlahSoal),
        distribusi,
      });

      clearInterval(stepTimer);
      setCurrentStep(EXTRACT_STEPS.length - 1);

      // Simpan pipeline_log jika ada
      if(result._pipeline_log){
        setPipelineLog(result._pipeline_log);
      }

      const soalList=Object.entries(result)
        .filter(([key]) => key !== "_pipeline_log")
        .flatMap(([level,val])=>
          (val.generated_soal||[]).map(s=>normalizeSoalExtract(s,level))
        );
      if(soalList.length===0){setError("Soal kosong. Coba dokumen lain.");return;}

      const isNewData=jenjangData.isNew||modulData.isNew||topikData.isNew;
      navigate("/output",{state:{
        soalList,
        id_topik:     topikData.value||null,
        tipe:         "extract",
        judul:        `${modulData.nama} - ${topikData.nama} - ${jenjangData.nama}`,
        isNewModulTopik: isNewData,
        modulNama:    modulData.nama,
        topikNama:    topikData.nama,
        jenjangNama:  jenjangData.nama,
        id_jenjang:   jenjangData.value,
        pipelineLog:  result._pipeline_log || null,
      }});
    }catch(err){
      clearInterval(stepTimer);
      setError("Gagal generate: "+err.message);
    }
    finally{setGenerating(false);}
  };

  return(
    <>
      {generating&&<GeneratingOverlay currentStepIndex={currentStep}/>}
      {showPipeline && pipelineLog && (
        <PipelineLogModal
          pipelineLog={pipelineLog}
          tipe="extract"
          onClose={()=>setShowPipeline(false)}
        />
      )}
      {/* FIX: Toast alert distribusi — muncul di pojok bawah tanpa perlu scroll */}
      <Toast toast={toast} onClose={()=>setToast(null)} />

      <div className="flex-1 space-y-4">
        {error&&<div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
        {uploadedFile&&<div className="bg-green-50 border border-green-400 text-green-700 px-3 py-2 rounded-lg text-sm">✓ File siap: <strong>{uploadedFile.name}</strong></div>}
        <div className="bg-blue-50 border border-blue-200 text-blue-600 px-3 py-2 rounded-lg text-xs">💡 Semua field bisa dipilih dari database atau diketik langsung jika belum ada.</div>

        {/* Tombol lihat pipeline log jika sudah pernah generate */}
        {pipelineLog && (
          <button
            onClick={()=>setShowPipeline(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#3A2DB8] text-[#3A2DB8] text-[13px] font-medium hover:bg-[#3A2DB8] hover:text-white transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0H3"/>
            </svg>
            Lihat Pipeline Log
          </button>
        )}

        <div className="flex gap-4">
          <ComboSelectField label="Jenjang" placeholder="Pilih atau ketik jenjang baru" options={jenjangList} value={jenjangData?.value} onChange={setJenjangData}/>
          <ComboSelectField label="Modul"   placeholder="Pilih atau ketik modul baru"   options={modulList}   value={modulData?.value}   onChange={setModulData}/>
        </div>
        <ComboSelectField label="Topik" placeholder={modulData?.nama?"Pilih atau ketik topik baru":"Isi modul dulu"} options={topikList} value={topikData?.value} onChange={setTopikData} disabled={!modulData?.nama}/>

        <div>
          <label className="text-[#3A2DB8] font-semibold text-[13px]">Jumlah Soal</label>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Input jumlah soal"
            value={jumlahSoal}
            onChange={e=>{const v=e.target.value; if(v===""||/^[0-9]+$/.test(v))setJumlahSoal(v);}}
            className={`w-full mt-2 p-2.5 rounded-lg border outline-none text-[13px] ${jumlahSoal?"border-[#3A2DB8] text-[#3A2DB8]":"border-gray-300 text-gray-400 placeholder-gray-400"}`}
          />
        </div>

        <div>
          <label className="text-[#3A2DB8] font-semibold text-[13px]">Distribusi Level Kognitif</label>
          <div className="mt-2"><LevelSelector onChange={setDistribusi}/></div>
        </div>

        <div className="flex justify-end pt-1">
          <button onClick={handleGenerate} disabled={generating}
            className="px-8 py-2.5 rounded-lg bg-[#3A2DB8] text-white font-semibold text-[14px] hover:opacity-90 transition disabled:opacity-50">
            {generating?"Generating...":"Kirim"}
          </button>
        </div>
      </div>
    </>
  );
}