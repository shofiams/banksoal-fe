import { useState } from "react";
import Navbar from "../../components/layout/Navbar";
import ExtractForm from "./components/ExtractForm";
import UploadFile from "./components/UploadFile";

export default function ExtractPage() {
  const [uploadedFile, setUploadedFile] = useState(null);

  return (
    <div className="h-screen overflow-hidden bg-[#3A2DB8] flex flex-col">

      {/* NAVBAR */}
      <div className="px-5 pt-4 flex-shrink-0">
        <Navbar />
      </div>

      {/* CONTENT */}
      <div className="flex-1 px-5 pb-4 pt-3 overflow-hidden">
        <div className="bg-white rounded-xl h-full flex flex-col overflow-hidden">

          {/* HEADER */}
          <div className="flex justify-between items-center px-8 pt-6 pb-4 flex-shrink-0">
            <h1 className="text-[26px] font-semibold text-[#3A2DB8]">
              Mulai Buat Soal Baru !
            </h1>
          </div>
          <div className="border-b border-[#3A2DB8] mx-8 flex-shrink-0"></div>

          {/* BODY */}
          <div className="flex-1 overflow-y-auto px-8 py-5">
            <div className="flex gap-10 min-h-full pb-4">
              <UploadFile onFileSelect={setUploadedFile} />
              <ExtractForm uploadedFile={uploadedFile} />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}