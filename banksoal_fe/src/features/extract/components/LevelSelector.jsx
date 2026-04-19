import { useState, useEffect } from "react";

const LEVEL_GROUPS = [
  { level: "LOTS", label: "LOTS", desc: "Lower Order Thinking", subs: ["C1","C2"], color: "blue"   },
  { level: "MOTS", label: "MOTS", desc: "Middle Order Thinking", subs: ["C3"],      color: "yellow" },
  { level: "HOTS", label: "HOTS", desc: "Higher Order Thinking", subs: ["C4","C5","C6"], color: "red" },
];

const SUB_DESC = {
  C1: "Mengingat", C2: "Memahami",
  C3: "Mengaplikasikan",
  C4: "Menganalisis", C5: "Mengevaluasi", C6: "Mencipta",
};

const COLOR = {
  blue:   { bg:"bg-blue-50",   border:"border-blue-300",  text:"text-blue-700",  badge:"bg-blue-100 text-blue-700",   input:"focus:border-blue-400"   },
  yellow: { bg:"bg-yellow-50", border:"border-yellow-300",text:"text-yellow-700",badge:"bg-yellow-100 text-yellow-700",input:"focus:border-yellow-400" },
  red:    { bg:"bg-red-50",    border:"border-red-300",   text:"text-red-700",   badge:"bg-red-100 text-red-700",     input:"focus:border-red-400"     },
};

export default function LevelSelector({ onChange }) {
  const [subValues, setSubValues] = useState({ C1:0, C2:0, C3:0, C4:0, C5:0, C6:0 });
  const [expanded,  setExpanded]  = useState({ LOTS:false, MOTS:false, HOTS:false });
  // Gunakan string sementara saat mengetik agar tidak auto-replace
  const [inputTexts, setInputTexts] = useState({ C1:"", C2:"", C3:"", C4:"", C5:"", C6:"" });

  useEffect(() => {
    onChange({ ...subValues });
  }, [subValues]);

  const handleInputChange = (sub, val) => {
    // Simpan teks apa adanya agar tidak auto-replace saat mengetik
    setInputTexts(prev => ({ ...prev, [sub]: val }));
  };

  const handleInputBlur = (sub, val) => {
    // Baru parse & simpan ke state angka saat blur (selesai mengetik)
    const num = Math.max(0, parseInt(val) || 0);
    setSubValues(prev => ({ ...prev, [sub]: num }));
    setInputTexts(prev => ({ ...prev, [sub]: num === 0 ? "" : String(num) }));
  };

  const handleInputFocus = (sub) => {
    // Saat focus, tampilkan nilai angka saat ini agar bisa diedit
    const current = subValues[sub];
    setInputTexts(prev => ({ ...prev, [sub]: current === 0 ? "" : String(current) }));
  };

  const toggleExpand = (level) => setExpanded(prev => ({ ...prev, [level]: !prev[level] }));

  const subtotalOf = (subs) => subs.reduce((s,c) => s + (Number(subValues[c])||0), 0);
  const grandTotal = Object.values(subValues).reduce((s,v) => s + (Number(v)||0), 0);

  return (
    <div className="space-y-2">
      {LEVEL_GROUPS.map(({ level, label, desc, subs, color }) => {
        const c        = COLOR[color];
        const isOpen   = expanded[level];
        const subtotal = subtotalOf(subs);

        return (
          <div key={level} className={`border rounded-lg overflow-hidden ${c.border}`}>
            <button type="button" onClick={() => toggleExpand(level)}
              className={`w-full flex items-center justify-between px-4 py-2.5 ${c.bg} hover:opacity-90 transition`}>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`font-bold text-[13px] ${c.text}`}>{label}</span>
                <span className="text-gray-400 text-[11px]">({desc})</span>
                <span className="text-gray-400 text-[11px]">— {subs.join(", ")}</span>
              </div>
              <div className="flex items-center gap-2">
                {subtotal > 0 && (
                  <span className={`text-[12px] font-semibold px-2 py-0.5 rounded-full ${c.badge}`}>
                    {subtotal} soal
                  </span>
                )}
                <svg className={`w-4 h-4 ${c.text} transition-transform duration-200 ${isOpen?"rotate-180":""}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
                </svg>
              </div>
            </button>

            {isOpen && (
              <div className={`px-4 py-3 bg-white border-t ${c.border} flex flex-wrap gap-5`}>
                {subs.map(sub => (
                  <div key={sub} className="flex flex-col gap-1">
                    <span className={`text-[11px] font-bold ${c.text}`}>{sub}</span>
                    <span className="text-gray-400 text-[10px]">{SUB_DESC[sub]}</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        value={inputTexts[sub]}
                        placeholder="0"
                        onChange={e => handleInputChange(sub, e.target.value)}
                        onBlur={e  => handleInputBlur(sub, e.target.value)}
                        onFocus={()=> handleInputFocus(sub)}
                        className={`w-16 border rounded-lg px-2 py-1.5 text-[13px] text-center outline-none transition
                          ${subValues[sub] > 0 ? `border-[#3A2DB8] ${c.text} font-semibold` : "border-gray-300 text-gray-400"}
                          ${c.input}`}
                      />
                      <span className="text-gray-400 text-[11px]">soal</span>
                    </div>
                  </div>
                ))}
                {subs.length > 1 && subtotal > 0 && (
                  <div className="flex items-end ml-auto pb-1">
                    <span className="text-gray-400 text-[11px]">Subtotal: </span>
                    <span className={`text-[13px] font-bold ${c.text} ml-1`}>{subtotal}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {grandTotal > 0 && (
        <div className="flex justify-end">
          <span className="text-[12px] text-gray-500">
            Total dipilih: <span className="font-bold text-[#3A2DB8]">{grandTotal} soal</span>
          </span>
        </div>
      )}
    </div>
  );
}
