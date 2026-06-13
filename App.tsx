import React, { useState } from 'react';
import ApiKeySelector from './components/ApiKeySelector';
import ImageUploader from './components/ImageUploader';
import CostumeUploader from './components/CostumeUploader';
import ResultCard from './components/ResultCard';
import { generateImageStep, generateSocialCaptions } from './services/geminiService';
import { ReferenceImage, GenerationResult, UserInput, HistoryItem } from './types';
import { generateId } from './utils';

const App: React.FC = () => {
  const [apiKeyReady, setApiKeyReady] = useState(false);
  const [images, setImages] = useState<ReferenceImage[]>([]);
  const [costumeImage, setCostumeImage] = useState<ReferenceImage | null>(null);
  const [prepClothingImage, setPrepClothingImage] = useState<ReferenceImage | null>(null);
  const [inputs, setInputs] = useState<UserInput>({ characterName: '', sourceName: '' });
  const [isGenerating, setIsGenerating] = useState(false);
  const [socialText, setSocialText] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const [results, setResults] = useState<{
    prep: GenerationResult;
    final: GenerationResult;
    fail: GenerationResult;
  }>({
    prep: { step: 1, imageUrl: null, loading: false, error: null, promptType: 'prep', description: 'Early preparation stage, gathering materials.' },
    final: { step: 2, imageUrl: null, loading: false, error: null, promptType: 'final', description: 'The visually stunning cardboard masterpiece.' },
    fail: { step: 3, imageUrl: null, loading: false, error: null, promptType: 'fail', description: 'The chaotic mid-process reality.' },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setInputs(prev => ({ ...prev, [name]: value }));
  };

  const addToHistory = (result: GenerationResult) => {
    if (result.imageUrl) {
      setHistory(prev => [{
        id: generateId(),
        timestamp: Date.now(),
        step: result.step,
        imageUrl: result.imageUrl!,
        promptType: result.promptType,
        characterName: inputs.characterName || 'Unknown'
      }, ...prev]);
    }
  };

  const handleGenerate = async () => {
    if (images.length === 0) {
      alert("Please upload at least one reference photo of the model.");
      return;
    }
    if (!inputs.characterName || !inputs.sourceName) {
      alert("Please enter character and source names.");
      return;
    }

    setIsGenerating(true);
    setSocialText(null);

    // Archive current results to history if they exist
    addToHistory(results.prep);
    addToHistory(results.final);
    addToHistory(results.fail);

    // Reset results
    setResults(prev => ({
      prep: { ...prev.prep, imageUrl: null, error: null, loading: true },
      final: { ...prev.final, imageUrl: null, error: null, loading: true },
      fail: { ...prev.fail, imageUrl: null, error: null, loading: true },
    }));

    // Trigger Social Text Generation Parallel
    generateSocialCaptions(inputs.characterName, inputs.sourceName)
      .then(text => setSocialText(text))
      .catch(err => console.error(err));

    try {
      // Step 1: Prep
      const prepUrl = await generateImageStep('prep', inputs.characterName, inputs.sourceName, images, [], costumeImage, prepClothingImage);
      setResults(prev => ({ ...prev, prep: { ...prev.prep, imageUrl: prepUrl, loading: false } }));

      // Step 2: Final (Needs Prep)
      const finalUrl = await generateImageStep('final', inputs.characterName, inputs.sourceName, images, [prepUrl], costumeImage, prepClothingImage);
      setResults(prev => ({ ...prev, final: { ...prev.final, imageUrl: finalUrl, loading: false } }));

      // Step 3: Fail (Needs Prep + Final)
      const failUrl = await generateImageStep('fail', inputs.characterName, inputs.sourceName, [], [prepUrl, finalUrl], costumeImage, prepClothingImage);
      setResults(prev => ({ ...prev, fail: { ...prev.fail, imageUrl: failUrl, loading: false } }));

    } catch (error: any) {
      console.error("Sequence Error:", error);
      setResults(prev => ({
        prep: { ...prev.prep, loading: false, error: prev.prep.imageUrl ? null : "Stopped" },
        final: { ...prev.final, loading: false, error: prev.final.imageUrl ? null : "Stopped" },
        fail: { ...prev.fail, loading: false, error: prev.fail.imageUrl ? null : "Stopped" },
      }));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateStep2 = async () => {
    if (!results.prep.imageUrl) return;

    // Archive current Step 2 and 3
    addToHistory(results.final);
    addToHistory(results.fail);

    // Set 2 and 3 to loading
    setResults(prev => ({
      ...prev,
      final: { ...prev.final, loading: true, error: null },
      fail: { ...prev.fail, loading: true, error: null }
    }));

    try {
      // Re-run Step 2 (uses original Prep + User Refs)
      const finalUrl = await generateImageStep('final', inputs.characterName, inputs.sourceName, images, [results.prep.imageUrl], costumeImage, prepClothingImage);
      setResults(prev => ({ ...prev, final: { ...prev.final, imageUrl: finalUrl, loading: false } }));

      // Re-run Step 3 (Needs Original Prep + New Final)
      const failUrl = await generateImageStep('fail', inputs.characterName, inputs.sourceName, [], [results.prep.imageUrl, finalUrl], costumeImage, prepClothingImage);
      setResults(prev => ({ ...prev, fail: { ...prev.fail, imageUrl: failUrl, loading: false } }));

    } catch (error) {
      console.error("Regeneration Error:", error);
       setResults(prev => ({
        ...prev,
        final: { ...prev.final, loading: false, error: "Regeneration failed" },
        fail: { ...prev.fail, loading: false, error: "Regeneration failed" },
      }));
    }
  };

  const resetApiKey = () => {
    if (window.confirm("Remove API Key from local storage?")) {
      localStorage.removeItem('gemini_api_key');
      setApiKeyReady(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-yellow-500 selection:text-slate-900 pb-20">
      {!apiKeyReady && <ApiKeySelector onKeySelected={() => setApiKeyReady(true)} />}

      <header className="pt-8 pb-12 px-6 text-center max-w-4xl mx-auto">
        <h1 className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 mb-4 tracking-tight">
          Cardboard Cosplay Creator
        </h1>
        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto">
          Turn your photos into a viral DIY story. From cardboard scraps to masterpiece (and the mess in between).
        </p>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Controls Section */}
        <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-2xl p-6 mb-12 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Character Name</label>
                <input
                  type="text"
                  name="characterName"
                  value={inputs.characterName}
                  onChange={handleInputChange}
                  placeholder="e.g. Stitch"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-yellow-500 focus:outline-none transition-all placeholder-slate-600 font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Source (Movie/Cartoon)</label>
                <input
                  type="text"
                  name="sourceName"
                  value={inputs.sourceName}
                  onChange={handleInputChange}
                  placeholder="e.g. Lilo & Stitch"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-yellow-500 focus:outline-none transition-all placeholder-slate-600 font-medium"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <CostumeUploader 
                    image={costumeImage} 
                    setImage={setCostumeImage} 
                    label="Target Costume (Optional)" 
                />
                <CostumeUploader 
                    image={prepClothingImage} 
                    setImage={setPrepClothingImage} 
                    label="Start Outfit (Optional)" 
                />
              </div>
            </div>

            <div className="flex flex-col justify-between">
              <ImageUploader images={images} setImages={setImages} />
              
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !apiKeyReady}
                className={`w-full py-4 mt-4 rounded-xl font-black text-lg shadow-lg flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] active:scale-[0.98] uppercase tracking-wider ${
                  isGenerating 
                    ? "bg-slate-800 text-slate-500 cursor-not-allowed" 
                    : "bg-gradient-to-r from-yellow-500 to-orange-600 text-slate-900 hover:shadow-orange-500/25"
                }`}
              >
                {isGenerating ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-slate-900" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  <>
                    Generate Story
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Results Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <ResultCard result={results.prep} />
          {/* Only Step 2 allows triggering a sequence regeneration */}
          <ResultCard 
            result={results.final} 
            onRegenerate={(!isGenerating && results.prep.imageUrl) ? handleRegenerateStep2 : undefined} 
          />
          <ResultCard result={results.fail} />
        </div>

        {/* Social Media Content */}
        {socialText && (
          <div className="mb-16 bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-3xl mx-auto shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500"></div>
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
              Social Media Pack
            </h2>
            <div className="prose prose-invert prose-yellow max-w-none whitespace-pre-wrap font-mono text-sm leading-relaxed text-slate-300">
              {socialText}
            </div>
            <button 
              onClick={() => navigator.clipboard.writeText(socialText)}
              className="absolute top-6 right-6 p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors"
              title="Copy to clipboard"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
            </button>
          </div>
        )}

        {/* History Gallery */}
        {history.length > 0 && (
          <div className="border-t border-slate-800 pt-12">
            <h2 className="text-xl font-bold text-slate-400 mb-6 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Previous Versions
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {history.map((item) => (
                <div key={item.id} className="relative group rounded-lg overflow-hidden border border-slate-800 aspect-[9/16]">
                  <img src={item.imageUrl} alt="History" className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent flex flex-col justify-end p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[9px] uppercase font-bold text-yellow-500 tracking-wider mb-0.5">
                      {item.promptType}
                    </span>
                    <span className="text-[10px] text-white truncate mb-1">{item.characterName}</span>
                    <a 
                      href={item.imageUrl} 
                      download={`history-${item.step}-${item.timestamp}.png`}
                      className="text-[9px] text-slate-300 hover:text-white underline"
                    >
                      Download
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <footer className="mt-20 py-8 border-t border-slate-900 text-center">
          <p className="text-slate-600 text-xs mb-4">
             AI Cardboard Cosplay Creator &copy; {new Date().getFullYear()}
          </p>
          <button 
            onClick={resetApiKey}
            className="text-slate-700 hover:text-red-500 text-[10px] uppercase font-bold tracking-widest transition-colors"
          >
            Reset API Key
          </button>
        </footer>
      </main>
    </div>
  );
};

export default App;