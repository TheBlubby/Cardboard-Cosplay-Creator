import React, { useEffect, useState } from 'react';
import { getSafeEnvApiKey } from '../utils';

interface ApiKeySelectorProps {
  onKeySelected: () => void;
}

const ApiKeySelector: React.FC<ApiKeySelectorProps> = ({ onKeySelected }) => {
  const [checking, setChecking] = useState(true);
  const [manualKey, setManualKey] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);

  useEffect(() => {
    // Check if window.aistudio is missing
    if (typeof window !== 'undefined' && !window.aistudio) {
      setShowManualInput(true);
    }
    checkKey();
  }, []);

  const checkKey = async () => {
    try {
      // 1. Check Local Storage
      if (localStorage.getItem('gemini_api_key')) {
        onKeySelected();
        return;
      }

      // 2. Check Process Env (Safe)
      const envKey = getSafeEnvApiKey();
      if (envKey) {
        onKeySelected();
        return;
      }

      // 3. Check AI Studio
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (hasKey) {
          onKeySelected();
          return;
        }
      }
    } catch (e) {
      console.error("Error checking key:", e);
    } finally {
      setChecking(false);
    }
  };

  const handleSelectKey = async () => {
    try {
      if (window.aistudio && window.aistudio.openSelectKey) {
        await window.aistudio.openSelectKey();
        onKeySelected();
      } else {
        const envKey = getSafeEnvApiKey();
        if (envKey) {
            onKeySelected();
        } else {
            setShowManualInput(true);
        }
      }
    } catch (error) {
      console.error("Key selection failed:", error);
      setShowManualInput(true);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualKey.trim().length > 0) {
      localStorage.setItem('gemini_api_key', manualKey.trim());
      onKeySelected();
    }
  };

  if (checking) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-10 max-w-md w-full text-center shadow-2xl">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-lg shadow-blue-900/40">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
           </svg>
        </div>
        <h2 className="text-2xl font-black text-white mb-4 tracking-tight">Access Required</h2>
        <p className="text-zinc-400 mb-8 text-sm leading-relaxed">
          To generate high-quality <strong>Gemini 3 Pro</strong> assets (2K resolution), an API Key is required.
        </p>
        
        {!showManualInput ? (
          <>
            <button
              onClick={handleSelectKey}
              className="w-full py-4 bg-white text-black font-black rounded-xl hover:bg-zinc-200 transition-all transform active:scale-95 shadow-xl uppercase tracking-widest text-xs mb-4"
            >
              Select API Key via Google
            </button>
            <button 
              onClick={() => setShowManualInput(true)}
              className="text-zinc-500 text-xs hover:text-white transition-colors underline decoration-zinc-700"
            >
              Or enter key manually
            </button>
          </>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-4 animate-fade-in">
             <div className="relative">
                <input
                  type="password"
                  value={manualKey}
                  onChange={(e) => setManualKey(e.target.value)}
                  placeholder="Paste Gemini API Key here"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all placeholder-zinc-500 text-sm"
                  autoFocus
                />
             </div>
             <button
              type="submit"
              disabled={!manualKey}
              className="w-full py-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-500 transition-all transform active:scale-95 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Save & Continue
            </button>
            {window.aistudio && (
                <button 
                type="button"
                onClick={() => setShowManualInput(false)}
                className="text-zinc-500 text-xs hover:text-white transition-colors"
                >
                Back
                </button>
            )}
          </form>
        )}

        <p className="mt-6 text-[10px] text-zinc-600 uppercase font-bold tracking-widest">
          Secure connection via Google AI Studio
        </p>
      </div>
    </div>
  );
};

export default ApiKeySelector;