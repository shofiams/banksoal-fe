// ============================================================
// KONFIGURASI URL BACKEND
// Ganti BASE_URL sesuai mode yang sedang kamu pakai:
//
// MODE LOCAL  (backend di laptop):
//   const BASE_URL = "http://localhost:8000/api/v1";
//
// MODE COLAB  (backend di Google Colab):
//   Salin URL dari output Cell 5 Colab, contoh:
//   const BASE_URL = "https://xxxx-xx-xx.ngrok-free.app/api/v1";
// ============================================================

const BASE_URL = "http://localhost:8000/api/v1"; // ← GANTI INI SAAT PAKAI COLAB

async function apiFetch(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const config = {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  };
  if (config.body instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  const response = await fetch(url, config);
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || `Error ${response.status}`);
  }
  return response.json();
}

// ── MASTER DATA ──────────────────────────────────────────────
export const getJenjang = () => apiFetch("/master/jenjang");
export const getModul   = () => apiFetch("/master/modul");
export const getTopik   = (jenjangId = null, modulId = null) => {
  const p = new URLSearchParams();
  if (jenjangId) p.append("jenjang_id", jenjangId);
  if (modulId)   p.append("modul_id",   modulId);
  return apiFetch(`/master/topik${p.toString() ? "?" + p : ""}`);
};

// ── AI RECREATE ───────────────────────────────────────────────
export const recreateSoal = (payload) =>
  apiFetch("/ai/recreate", { method: "POST", body: JSON.stringify(payload) });

// ── AI EXTRACT ────────────────────────────────────────────────
export const fullGenerateExtract = (file, params) => {
  const { distribusi, ...rest } = params;
  const fd = new FormData();
  fd.append("file", file);

  Object.entries(rest).forEach(([k, v]) => fd.append(k, v));

  if (distribusi) {
    fd.append("c1", distribusi.C1 || 0);
    fd.append("c2", distribusi.C2 || 0);
    fd.append("c3", distribusi.C3 || 0);
    fd.append("c4", distribusi.C4 || 0);
    fd.append("c5", distribusi.C5 || 0);
    fd.append("c6", distribusi.C6 || 0);
  }

  return apiFetch("/ai/extract/full-generate", { method: "POST", body: fd });
};

// ── SOAL MANAGEMENT ───────────────────────────────────────────
export const saveSoal   = (payload) =>
  apiFetch("/soal/save", { method: "POST", body: JSON.stringify(payload) });
export const getSoal    = (topikId = null) =>
  apiFetch(`/soal${topikId ? "?topik_id=" + topikId : ""}`);
export const deleteSoal = (soalId) =>
  apiFetch(`/soal/${soalId}`, { method: "DELETE" });