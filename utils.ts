export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // Remove the Data-URL prefix (e.g., "data:image/jpeg;base64,") to get raw base64
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      } else {
        reject(new Error('Failed to convert file to base64'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

export const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });
  };

// Robust ID generator that works in all environments (some browsers lack crypto.randomUUID in insecure contexts)
export const generateId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID();
    } catch (e) {
      // Fallback if it fails
    }
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

// Safe way to get API key without crashing if process is undefined
export const getSafeEnvApiKey = (): string | undefined => {
  try {
    // 1. Try accessing via globalThis to prevent "ReferenceError: process is not defined"
    // This is safer than `typeof process` in some strict bundler environments.
    const globalScope = 
      (typeof globalThis !== 'undefined' ? globalThis : 
      (typeof window !== 'undefined' ? window : 
      (typeof self !== 'undefined' ? self : {}))) as any;

    if (globalScope.process?.env?.API_KEY) {
      return globalScope.process.env.API_KEY;
    }

    // 2. Standard check (sometimes replaced by bundlers with string literals)
    // We wrap this in a block to ensure syntax parsers don't choke
    if (typeof process !== 'undefined' && process.env) {
      return process.env.API_KEY;
    }
  } catch (e) {
    // Completely ignore errors during environment check
  }
  return undefined;
};