import { useState } from "react";

// ── Ikon per step ──────────────────────────────────────────
const STEP_ICONS = {
  step_parse:               "📄",
  step_preprocess:          "🧹",
  step_chunking:            "✂️",
  step_embedding:           "🔢",
  step_vectordb:            "🗄️",
  step_query_builder:       "🔍",
  step_embedding_query:     "🔢",
  step_semantic_search:     "🎯",
  step_generate:            "🤖",
  step_parameter:           "⚙️",
  step_get_soal_lama:       "📚",
  step_embedding_soal:      "🔢",
  step_vector_db:           "🗄️",
  step_substansi:           "📋",
  step_context_engineering: "🛠️",
  step_parse_validate:      "✅",
};

// ── Visualisasi Token → ID ─────────────────────────────────
function TokenVisualizer({ tokens, tokenIds }) {
  if (!tokens || tokens.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-2">
        Teks → Token → ID Angka (proses embedding)
      </p>
      <div className="flex flex-wrap gap-1.5">
        {tokens.map((tok, i) => (
          <div key={i} className="flex flex-col items-center">
            {/* Token kata */}
            <span className="bg-indigo-100 text-indigo-800 text-[11px] font-mono px-2 py-0.5 rounded-t-md border border-indigo-200 whitespace-nowrap">
              {tok}
            </span>
            {/* ID angka */}
            <span className="bg-orange-100 text-orange-700 text-[10px] font-mono px-2 py-0.5 rounded-b-md border border-orange-200 border-t-0">
              {tokenIds?.[i] ?? "?"}
            </span>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-indigo-400 mt-2 italic">
        🔵 Token = potongan kata &nbsp;|&nbsp; 🟠 ID = angka representasi yang masuk ke IndoBERT
      </p>
    </div>
  );
}

// ── Visualisasi Output Vektor ──────────────────────────────
function VektorVisualizer({ vektor }) {
  if (!vektor || vektor.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-2">
        Output Vektor — 10 dimensi pertama dari 768 total
      </p>
      <div className="flex flex-wrap gap-1">
        {vektor.map((v, i) => (
          <div key={i} className={`flex flex-col items-center rounded border px-1.5 py-0.5
            ${v >= 0 ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
            <span className="text-[9px] text-gray-400">[{i}]</span>
            <span className={`text-[10px] font-mono font-semibold
              ${v >= 0 ? "text-green-700" : "text-red-700"}`}>
              {v}
            </span>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-gray-400 mt-2 italic">
        🟢 positif &nbsp;|&nbsp; 🔴 negatif &nbsp;|&nbsp; Setiap angka merepresentasikan makna semantik teks dalam ruang 768 dimensi
      </p>
    </div>
  );
}

// ── Cek apakah data punya field embedding ─────────────────
const isEmbeddingData = (obj) =>
  obj && typeof obj === "object" &&
  ("tokens" in obj || "output_vektor_preview" in obj);

// ── Render satu object embedding ──────────────────────────
function EmbeddingCard({ data }) {
  const metaEntries = Object.entries(data).filter(
    ([k]) => !["tokens", "token_ids", "output_vektor_preview"].includes(k)
  );
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-1.5">
      {/* Info meta */}
      {metaEntries.map(([k, v]) => (
        <div key={k} className="flex gap-2 text-[12px] flex-wrap">
          <span className="text-gray-400 font-medium min-w-[140px] flex-shrink-0">
            {k.replace(/_/g, " ")}:
          </span>
          <span className="text-gray-700 break-all flex-1">
            {typeof v === "object" ? JSON.stringify(v) : String(v)}
          </span>
        </div>
      ))}
      {/* Token → ID */}
      <TokenVisualizer tokens={data.tokens} tokenIds={data.token_ids} />
      {/* Vektor output */}
      <VektorVisualizer vektor={data.output_vektor_preview} />
    </div>
  );
}

// ── OutputRenderer universal ───────────────────────────────
function OutputRenderer({ data }) {
  if (!data) return null;

  // Array of items
  if (Array.isArray(data)) {
    return (
      <div className="space-y-3">
        {data.map((item, idx) =>
          isEmbeddingData(item) ? (
            <EmbeddingCard key={idx} data={item} />
          ) : (
            <div key={idx} className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-[12px]">
              {typeof item === "object" ? (
                Object.entries(item).map(([k, v]) => (
                  <div key={k} className="flex gap-2 flex-wrap">
                    <span className="text-gray-400 font-medium min-w-[100px]">
                      {k.replace(/_/g, " ")}:
                    </span>
                    <span className="text-gray-700 break-all flex-1">{String(v)}</span>
                  </div>
                ))
              ) : (
                <span className="text-gray-700">{String(item)}</span>
              )}
            </div>
          )
        )}
      </div>
    );
  }

  // Single object — cek embedding
  if (typeof data === "object") {
    if (isEmbeddingData(data)) {
      return <EmbeddingCard data={data} />;
    }
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-1.5">
        {Object.entries(data).map(([k, v]) => (
          <div key={k} className="flex gap-2 text-[12px] flex-wrap">
            <span className="text-gray-400 font-medium min-w-[140px] flex-shrink-0">
              {k.replace(/_/g, " ")}:
            </span>
            <span className="text-gray-700 break-all flex-1">
              {typeof v === "object" ? JSON.stringify(v) : String(v)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  // String / number
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-[12px] text-gray-700 break-all">
      {String(data)}
    </div>
  );
}

// ── StepCard ───────────────────────────────────────────────
function StepCard({ stepKey, stepData, isOpen, onToggle }) {
  const icon = STEP_ICONS[stepKey] || "⚙️";
  const { label, durasi_detik, output_sample, ...meta } = stepData;
  const metaEntries = Object.entries(meta).filter(
    ([k]) => !["label", "durasi_detik", "output_sample"].includes(k)
  );

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition text-left"
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">{icon}</span>
          <div>
            <span className="font-semibold text-[14px] text-gray-800">{label}</span>
            {durasi_detik !== undefined && (
              <span className="ml-3 text-[11px] text-gray-400 font-normal">
                ⏱ {durasi_detik}s
              </span>
            )}
          </div>
        </div>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="px-4 py-3 bg-white space-y-3">
          {/* Badge meta info */}
          {metaEntries.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {metaEntries.map(([k, v]) => (
                <div key={k} className="bg-blue-50 rounded-lg px-3 py-1.5 text-[11px]">
                  <span className="text-blue-400 font-medium uppercase tracking-wide">
                    {k.replace(/_/g, " ")}:{" "}
                  </span>
                  <span className="text-blue-800 font-semibold">{String(v)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Output sample */}
          {output_sample && (
            <div>
              <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wide mb-2">
                Output Sample
              </p>
              <OutputRenderer data={output_sample} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── MAIN MODAL ─────────────────────────────────────────────
export default function PipelineLogModal({ pipelineLog, tipe, onClose }) {
  const [openSteps, setOpenSteps] = useState({});

  if (!pipelineLog) return null;

  const toggleStep = (key) =>
    setOpenSteps((prev) => ({ ...prev, [key]: !prev[key] }));

  const { per_level, ...mainSteps } = pipelineLog;

  const EXTRACT_ORDER = [
    "step_parse", "step_preprocess", "step_chunking",
    "step_embedding", "step_vectordb",
  ];
  const RECREATE_ORDER = [
    "step_parameter", "step_get_soal_lama", "step_embedding_soal",
    "step_vector_db", "step_preprocess", "step_substansi",
    "step_context_engineering", "step_generate", "step_parse_validate",
  ];

  const stepOrder = tipe === "extract" ? EXTRACT_ORDER : RECREATE_ORDER;
  const orderedMainKeys = [
    ...stepOrder.filter((k) => mainSteps[k]),
    ...Object.keys(mainSteps).filter((k) => !stepOrder.includes(k)),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#3A2DB8] flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24"
                stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0H3" />
              </svg>
            </div>
            <div>
              <h2 className="font-bold text-[16px] text-[#3A2DB8]">
                Pipeline Log — AI {tipe === "extract" ? "Extract" : "Recreate"}
              </h2>
              <p className="text-[11px] text-gray-400">Output setiap tahap pemrosesan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition text-gray-500"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24"
              stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">

          {/* Main steps */}
          {orderedMainKeys.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                {tipe === "extract" ? "📁 Proses Dokumen" : "🔄 Proses Recreate"}
              </p>
              <div className="space-y-2">
                {orderedMainKeys.map((key) => (
                  <StepCard
                    key={key}
                    stepKey={key}
                    stepData={mainSteps[key]}
                    isOpen={!!openSteps[key]}
                    onToggle={() => toggleStep(key)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Per-level steps (Extract) */}
          {per_level && Object.keys(per_level).length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2 mt-4">
                🎯 Generate Per Level Kognitif
              </p>
              {Object.entries(per_level).map(([subLevel, levelSteps]) => (
                <div key={subLevel} className="mb-3">
                  <div className="flex items-center gap-2 mb-1.5 px-1">
                    <span className="bg-[#3A2DB8] text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
                      {subLevel}
                    </span>
                    <div className="flex-1 h-px bg-gray-200" />
                  </div>
                  <div className="space-y-2">
                    {Object.entries(levelSteps).map(([stepKey, stepData]) => {
                      const fullKey = `${subLevel}_${stepKey}`;
                      return (
                        <StepCard
                          key={fullKey}
                          stepKey={stepKey}
                          stepData={stepData}
                          isOpen={!!openSteps[fullKey]}
                          onToggle={() => toggleStep(fullKey)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 flex-shrink-0 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#3A2DB8] text-white rounded-lg text-[13px] font-semibold hover:opacity-90 transition"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}