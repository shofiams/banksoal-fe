import React, { useState } from "react";

const DeleteModal = ({ onCancel, onConfirm }) => {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    // Jeda agar spinner sempat terrender sebelum proses
    await new Promise(resolve => setTimeout(resolve, 800));
    await onConfirm();
  };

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
          <img src="/delete_icon.png" alt="Delete" className="w-24 h-24 object-contain" />
        )}

        <div className="flex gap-4 mt-2">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-8 py-2 rounded-lg bg-[#3A2DB8] text-white text-[14px] font-semibold hover:opacity-90 transition disabled:opacity-40"
          >
            Batal
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="px-8 py-2 rounded-lg bg-[#E61F1F] text-white text-[14px] font-semibold hover:opacity-90 transition disabled:opacity-40 min-w-[80px] flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Hapus
              </>
            ) : "Hapus"}
          </button>
        </div>

      </div>
    </div>
  );
};

export default DeleteModal;