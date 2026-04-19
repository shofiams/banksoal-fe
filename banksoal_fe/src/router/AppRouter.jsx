import { BrowserRouter, Routes, Route } from "react-router-dom";
import MenuPage from "../features/menu/MenuPage";
import RecreatePage from "../features/recreate/RecreatePage";
import ExtractPage from "../features/extract/ExtractPage";
import OutputSoal from "../features/outputsoal/OutputSoal";
import SoalPage from "../features/soal/SoalPage";
// PENGUJIAN — hapus baris ini saat penyerahan ke mitra
import PengujianPage from "../features/pengujian/PengujianPage";


export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"         element={<MenuPage />} />
        <Route path="/recreate" element={<RecreatePage />} />
        <Route path="/extract"  element={<ExtractPage />} />
        <Route path="/output"   element={<OutputSoal />} />
        <Route path="/soal"     element={<SoalPage />} />
        {/* PENGUJIAN — hapus route ini saat penyerahan ke mitra */}
        <Route path="/pengujian" element={<PengujianPage />} />
      </Routes>
    </BrowserRouter>
  );
}
