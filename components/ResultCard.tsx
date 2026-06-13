import React from 'react';
import { GenerationResult } from '../types';

interface ResultCardProps {
  result: GenerationResult;
  onRegenerate?: () => void;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onRegenerate }) => {
  return (
    <div className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-xl flex flex-col h-full relative group">
      <div className="p-3 border-b border-slate-700 bg-slate-900/50 flex justify-between items-center">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-yellow-500 text-slate-900 text-xs font-bold">
            {result.step}
          </span>
          <span className="uppercase tracking-wider text-[10px] text-slate-400">
            {result.promptType === 'prep' && 'The Setup'}
            {result.promptType === 'final' && 'The Masterpiece'}
            {result.promptType === 'fail' && 'The Reality'}
          </span>
        </h3>
      </div>

      <div className="relative w-full aspect-[9/16] bg-slate-950 flex items-center justify-center overflow-hidden">
        {result.loading ? (
          <div className="flex flex-col items-center p-6 text-center animate-pulse">
            <div className="w-10 h-10 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-yellow-500 font-semibold text-xs">Generating...</p>
            <p className="text-slate-500 text-[10px] mt-1">Creating 2K Asset</p>
          </div>
        ) : result.imageUrl ? (
          <>
            <img 
              src={result.imageUrl} 
              alt={`Step ${result.step}`} 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            
            {/* Overlay */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 p-4 backdrop-blur-sm">
              <a 
                href={result.imageUrl} 
                download={`cosplay-${result.promptType}.png`}
                className="px-6 py-2 bg-white text-slate-900 rounded-full font-bold text-xs hover:bg-slate-200 transition-colors transform active:scale-95"
              >
                Download HD
              </a>
              {onRegenerate && (
                <button
                  onClick={onRegenerate}
                  className="px-6 py-2 bg-yellow-500 hover:bg-yellow-400 text-slate-900 rounded-full font-bold text-xs transition-all transform active:scale-95 shadow-lg flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Regenerate
                </button>
              )}
            </div>
          </>
        ) : result.error ? (
          <div className="p-4 text-center text-red-400">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mx-auto mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-xs">{result.error}</p>
             {onRegenerate && (
                <button onClick={onRegenerate} className="mt-3 text-yellow-500 hover:underline text-xs">Try Again</button>
            )}
          </div>
        ) : (
          <div className="text-slate-600 text-xs text-center px-6">
            <span className="block mb-2 text-2xl opacity-20">✨</span>
            Waiting for input
          </div>
        )}
      </div>
      <div className="bg-slate-900 p-3 border-t border-slate-700 min-h-[60px]">
        <p className="text-[10px] text-slate-400 leading-relaxed line-clamp-3">
            {result.description}
        </p>
      </div>
    </div>
  );
};

export default ResultCard;