import React, { useRef } from 'react';
import { ReferenceImage } from '../types';
import { readFileAsDataURL, generateId } from '../utils';

interface CostumeUploaderProps {
  image: ReferenceImage | null;
  setImage: React.Dispatch<React.SetStateAction<ReferenceImage | null>>;
  label?: string;
}

const CostumeUploader: React.FC<CostumeUploaderProps> = ({ image, setImage, label = "Costume Reference (Optional)" }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const previewUrl = await readFileAsDataURL(file);
      setImage({
        id: generateId(),
        file,
        previewUrl,
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full">
      <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
        {label}
      </label>
      
      {image ? (
        <div className="relative group w-24 h-24 rounded-lg overflow-hidden border border-slate-600 bg-slate-800">
          <img src={image.previewUrl} alt="Preview" className="w-full h-full object-cover" />
          <button
            onClick={() => setImage(null)}
            className="absolute top-0 right-0 bg-black/60 hover:bg-red-600 text-white p-1 opacity-0 group-hover:opacity-100 transition-all w-full h-full flex items-center justify-center"
          >
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
          </button>
        </div>
      ) : (
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-24 h-24 rounded-lg border border-dashed border-slate-700 hover:border-yellow-500 hover:bg-slate-800/50 transition-all flex flex-col items-center justify-center text-slate-500 hover:text-yellow-500 gap-1"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span className="text-[9px] uppercase font-bold">Upload</span>
        </button>
      )}

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />
    </div>
  );
};

export default CostumeUploader;