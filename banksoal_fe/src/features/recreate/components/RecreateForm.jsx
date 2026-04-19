import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import LevelSelector from "./LevelSelector";
import { getJenjang, getModul, getTopik, recreateSoal } from "../../../services/api";
import PipelineLogModal from "../../../components/pipeline/PipelineLogModal";

const RECREATE_STEPS = [
  { key: "param",    label: "Memvalidasi parameter input..." },
  { key: "getsoal",  label: "Mengambil data soal lama dari database..." },
  { key: "embed",    label: "Embedding soal referensi (IndoBERT)..." },
  { key: "vectordb", label: "Membangun Vector DB dari soal lama..." },
  { key: "preproc",  label: "Pre-processing parameter..." },
  { key: "substansi",label: "Membangun substansi referensi..." },
  { key: "context",  label: "Context Engineering & build prompt..." },
  { key: "generate", label: "AI Gemini membuat soal baru..." },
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
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15M14.25 3.104c.251.023.501.05.75.082M19.8 15l-2.47 2.468A2.25 2.25 0 0115.72 18H8.28a2.25 2.25 0 01-1.609-.667L4.2 15m15.6 0l-3.17-3.169m0 0a3 3 0 10-4.244-4.243 3 3 0 004.244 4.243z"/>
          </svg>
        </div>
      </div>
      <h2 className="text-white text-[22px] font-semibold mb-2">AI Sedang Bekerja</h2>
      <p className="text-white/70 text-[14px] mb-8">Proses ini membutuhkan beberapa saat</p>
      <div className="bg-white/10 rounded-xl px-8 py-5 w-96 space-y-2.5 max-h-80 overflow-y-auto">
        {RECREATE_STEPS.map((s, i) => (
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

function SearchSelectField({ label, options, placeholder, value, onChange, disabled=false }) {
  const [open, setOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const ref = useRef(null);
  useEffect(() => { const f = options.find(o=>o.value===value); setSearchText(f?f.label:""); }, [value, options]);
  useEffect(() => {
    const h = e => { if(ref.current && !ref.current.contains(e.target)){ setOpen(false); const f=options.find(o=>o.value===value); setSearchText(f?f.label:""); }};
    document.addEventListener("mousedown",h); return ()=>document.removeEventListener("mousedown",h);
  }, [value, options]);
  const filtered = options.filter(o=>o.label.toLowerCase().includes(searchText.toLowerCase()));
  return (
    <div className="flex-1">
      <label className="text-[#3A2DB8] font-semibold text-[13px]">{label}</label>
      <div className="relative w-full mt-2" ref={ref}>
        <div className={`flex items-center w-full border rounded-lg bg-white px-3 ${disabled?"opacity-50":""} ${value?"border-[#3A2DB8]":"border-gray-300"}`}>
          <input type="text" placeholder={placeholder} value={searchText} disabled={disabled}
            onChange={e=>{setSearchText(e.target.value);onChange(null);setOpen(true);}} onFocus={()=>!disabled&&setOpen(true)}
            className="flex-1 py-2.5 outline-none text-[#3A2DB8] placeholder-gray-400 bg-transparent text-[13px] disabled:cursor-not-allowed"/>
          {searchText&&!disabled&&<button onClick={()=>{setSearchText("");onChange(null);setOpen(true);}} className="text-gray-400 mr-1">×</button>}
          <img src="/arrow.png" alt="" className="pointer-events-none w-4"/>
        </div>
        {open&&!disabled&&(
          <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-b-lg shadow-md -mt-[1px] max-h-44 overflow-y-auto">
            {filtered.length>0 ? filtered.map(opt=>(
              <div key={opt.value} onClick={()=>{setSearchText(opt.label);onChange(opt.value);setOpen(false);}}
                className={`px-3 py-2.5 cursor-pointer text-[13px] ${opt.value===value?"bg-[#3A2DB8] text-white":"text-gray-500 hover:bg-gray-50"}`}>{opt.label}</div>
            )) : <div className="px-3 py-2.5 text-red-500 text-[13px] flex gap-2"><span>⚠️</span><span>Tidak ada di database — gunakan <strong>Extract</strong>.</span></div>}
          </div>
        )}
      </div>
    </div>
  );
}

export default function RecreateForm() {
  const navigate = useNavigate();
  const [jenjangList,setJenjangList]=useState([]); const [modulList,setModulList]=useState([]); const [topikList,setTopikList]=useState([]);
  const [selectedJenjang,setSelectedJenjang]=useState(null); const [selectedModul,setSelectedModul]=useState(null); const [selectedTopik,setSelectedTopik]=useState(null);
  const [jumlahSoal,setJumlahSoal]=useState("");
  const [distribusi,setDistribusi]=useState({C1:0,C2:0,C3:0,C4:0,C5:0,C6:0});
  const [generating,setGenerating]=useState(false); const [error,setError]=useState(null); const [warning,setWarning]=useState(null);
  const [currentStep, setCurrentStep]=useState(0);
  const [pipelineLog, setPipelineLog]=useState(null);
  const [showPipeline, setShowPipeline]=useState(false);
  // FIX: state toast untuk alert distribusi
  const [toast, setToast]=useState(null);

  const showToast = (message, type = "warning", title = null) => {
    setToast({ message, type, title });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(()=>{ getJenjang().then(d=>setJenjangList(d.map(j=>({value:j.id,label:j.nama,nama:j.nama})))).catch(()=>{}); getModul().then(d=>setModulList(d.map(m=>({value:m.id,label:m.nama,nama:m.nama})))).catch(()=>{}); },[]);
  useEffect(()=>{ setSelectedTopik(null);setTopikList([]);setWarning(null); if(selectedJenjang||selectedModul){ getTopik(selectedJenjang,selectedModul).then(d=>{ const list=d.map(t=>({value:t.id,label:t.nama,nama:t.nama}));setTopikList(list); if(list.length===0&&selectedJenjang&&selectedModul)setWarning("Tidak ada topik untuk kombinasi ini. Gunakan Extract untuk data baru."); }).catch(()=>{}); } },[selectedJenjang,selectedModul]);

  const handleGenerate = async () => {
    setError(null);
    if(!selectedJenjang||!selectedModul||!selectedTopik){setError("Harap pilih Jenjang, Modul, dan Topik.");return;}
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

    const jObj=jenjangList.find(j=>j.value===selectedJenjang);
    const mObj=modulList.find(m=>m.value===selectedModul);
    const tObj=topikList.find(t=>t.value===selectedTopik);

    setGenerating(true);
    setCurrentStep(0);

    const stepTimer = setInterval(() => {
      setCurrentStep(prev => prev < RECREATE_STEPS.length - 2 ? prev + 1 : prev);
    }, 1800);

    try {
      const result=await recreateSoal({
        id_topik: selectedTopik,
        jenjang: jObj?.nama,
        modul: mObj?.nama,
        nama_topik: tObj?.nama,
        jumlah_soal: Number(jumlahSoal),
        distribusi_level: distribusi,
      });

      clearInterval(stepTimer);
      setCurrentStep(RECREATE_STEPS.length - 1);

      // Simpan pipeline_log
      if(result.pipeline_log){
        setPipelineLog(result.pipeline_log);
      }

      navigate("/output",{state:{
        soalList: result.data,
        id_topik: selectedTopik,
        tipe: "recreate",
        judul: `${mObj?.nama} - ${tObj?.nama} - ${jObj?.nama}`,
        pipelineLog: result.pipeline_log || null,
      }});
    } catch(err){
      clearInterval(stepTimer);
      setError("Gagal generate: "+err.message);
    }
    finally{setGenerating(false);}
  };

  return (
    <>
      {generating && <GeneratingOverlay currentStepIndex={currentStep}/>}
      {showPipeline && pipelineLog && (
        <PipelineLogModal
          pipelineLog={pipelineLog}
          tipe="recreate"
          onClose={()=>setShowPipeline(false)}
        />
      )}
      {/* FIX: Toast alert distribusi — muncul di pojok bawah tanpa perlu scroll */}
      <Toast toast={toast} onClose={()=>setToast(null)} />

      <div className="flex-1 space-y-4">
        {error   && <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
        {warning && <div className="bg-orange-50 border border-orange-400 text-orange-700 px-3 py-2.5 rounded-lg text-sm flex gap-2"><span>⚠️</span><div><p className="font-semibold text-[13px]">Topik tidak tersedia</p><p className="text-xs mt-0.5">{warning}</p></div></div>}
        <div className="bg-blue-50 border border-blue-200 text-blue-600 px-3 py-2 rounded-lg text-xs">ℹ️ Ketik untuk mencari — Recreate hanya bisa dilakukan untuk data yang sudah ada di database.</div>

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
          <SearchSelectField label="Jenjang" placeholder="Cari jenjang..." options={jenjangList} value={selectedJenjang} onChange={setSelectedJenjang}/>
          <SearchSelectField label="Modul"   placeholder="Cari modul..."   options={modulList}   value={selectedModul}   onChange={setSelectedModul}/>
        </div>
        <SearchSelectField label="Topik" placeholder={selectedJenjang||selectedModul?"Cari topik...":"Pilih jenjang/modul dulu"} options={topikList} value={selectedTopik} onChange={setSelectedTopik} disabled={!selectedJenjang&&!selectedModul}/>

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
          <div className="mt-2">
            <LevelSelector onChange={setDistribusi}/>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button onClick={handleGenerate} disabled={generating||!!warning}
            className="px-8 py-2.5 rounded-lg bg-[#3A2DB8] text-white font-semibold text-[14px] hover:opacity-90 transition disabled:opacity-50">
            {generating?"Generating...":"Kirim"}
          </button>
        </div>
      </div>
    </>
  );
}