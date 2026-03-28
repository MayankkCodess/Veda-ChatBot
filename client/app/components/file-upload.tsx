"use client";
import * as React from "react";
import { Upload } from "lucide-react";

const FileUploadComponent: React.FC = () => {
  const handleFileUploadButtonClick = () => {
    const el = document.createElement("input");
    el.setAttribute("type", "file");
    el.setAttribute("accept", "application/pdf");
    //so hume below ek event listener lagane hoga , jb user click krke file select kre toh kya ho
    el.addEventListener("change", async (ev) => {
      // so jab bhi koi user file ko select krega toh appko ynha pr e.target.files[0] mil jayega
      if (el.files && el.files.length > 0) {
        const file = el.files.item(0);
        if (file) {
          //so ab haam ynha pr kya karenge ki formdata create krenge
          const formData = new FormData();
          // 'pdf' backend mai check karo upload.single() krke tha , file above dekho isi mai
          formData.append("pdf", file);

          await fetch('http://localhost:8000/upload/pdf',
           { 
            method:'POST',
            body:formData
          }
          )
          console.log('file uploaded');
        }
      }
    });

    el.click();
  };

  return (
    <div className="bg-slate-900 text-white shadow-2xl flex justify-center items-center p-4 rounded-lg border-2">
      <div
        onClick={handleFileUploadButtonClick}
        className="flex flex-col gap-2 hover:cursor-pointer justify-center items-center"
      >
        <h3>Upload File Here</h3>
        <Upload />
      </div>
    </div>
  );
};

export default FileUploadComponent;
