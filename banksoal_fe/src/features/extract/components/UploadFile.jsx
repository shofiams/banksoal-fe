import { useState } from "react";

// onFileSelect(file) dipanggil saat user memilih file
// ExtractPage akan menerimanya dan meneruskan ke ExtractForm
export default function UploadFile({ onFileSelect }) {
  const [fileName, setFileName]   = useState(null);
  const [dragging, setDragging]   = useState(false);
  const [errorMsg, setErrorMsg]   = useState(null);

  const handleFile = (file) => {
    if (!file) return;
    const allowed = ["application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowed.includes(file.type)) {
      setErrorMsg("Hanya file PDF atau DOCX yang diperbolehkan.");
      setTimeout(() => setErrorMsg(null), 3500);
      return;
    }
    setErrorMsg(null);
    setFileName(file.name);
    if (onFileSelect) onFileSelect(file);
  };

  const handleChange = (e) => handleFile(e.target.files[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center w-64 h-64 border-2 border-dashed rounded-xl cursor-pointer transition-colors
          ${dragging ? "border-[#3A2DB8] bg-blue-50" : "border-gray-300 hover:border-[#3A2DB8] hover:bg-gray-50"}`}
      >
        <input
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={handleChange}
        />

        {fileName ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center">
            <span className="text-4xl">📄</span>
            <span className="text-sm text-[#3A2DB8] font-semibold break-all">{fileName}</span>
            <span className="text-xs text-gray-400">Klik untuk ganti file</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-400">
            <span className="text-4xl">☁️</span>
            <span className="text-sm font-medium">Upload File</span>
            <span className="text-xs text-center px-4">PDF atau DOCX, drag & drop atau klik</span>
          </div>
        )}
      </label>

      {/* Pesan error file tidak valid */}
      {errorMsg && (
        <div className="mt-3 flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs font-medium animate-pulse">
          <span>⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
