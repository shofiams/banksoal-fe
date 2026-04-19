import { useNavigate, useLocation } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  return (
    <div className="w-full h-[64px] bg-[#2563EB] rounded-[10px] flex items-center justify-between px-8">
      {/* LEFT: logo + nav links */}
      <div className="flex items-center gap-8">
        <h1 className="text-white text-[24px] font-semibold tracking-wide cursor-pointer" onClick={()=>navigate("/")}>
          Gypem Tools
        </h1>
        {/* Nav links */}
        <div className="flex items-center gap-1">
          <button onClick={()=>navigate("/")}
            className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition ${isActive("/")||(isActive("/recreate")||isActive("/extract"))?"text-white bg-white/20":"text-white/70 hover:text-white hover:bg-white/10"}`}>
            Buat Soal
          </button>
          <button onClick={()=>navigate("/soal")}
            className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition flex items-center gap-1.5 ${isActive("/soal")?"text-white bg-white/20":"text-white/70 hover:text-white hover:bg-white/10"}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Bank Soal
          </button>
        </div>
      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-3 text-white">
        <div className="text-right leading-tight">
          <p className="text-[15px] font-medium">Hi Admin !</p>
        </div>
        <div className="w-9 h-9 rounded-full bg-white"></div>
      </div>
    </div>
  );
}
